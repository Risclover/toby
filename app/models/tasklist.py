from copy import deepcopy
from enum import Enum

from sqlalchemy import CheckConstraint, Index, inspect
from app.extensions import db
from app.models.tasklist_member import TasklistMember
from app.models.task import Task
from flask_login import current_user


class ViewMode(str, Enum):
    DETAILED = 'detailed'
    COMPACT = 'compact'


class NewItemPosition(str, Enum):
    TOP = 'top'
    BOTTOM = 'bottom'


class SortOrder(str, Enum):
    MANUAL = 'manual'
    DUE_DATE = 'due_date'
    IMPORTANCE = 'importance'
    ALPHABETICAL = 'alphabetical'
    NEWEST = 'newest'
    OLDEST = 'oldest'


class FilterType(str, Enum):
    IMPORTANCE = 'importance'
    MEMBER = 'member'
    DUE_DATE = 'due_date'


class DuplicateMode(str, Enum):
    ONLY_UNCOMPLETE = 'only_uncomplete'
    ALL_PRESERVE = 'all_preserve'
    ALL_RESET = 'all_reset'


DEFAULT_TASKLIST_FILTERS = {
    "importance": "all",
    "assignedToId": None,
    "time": "all",
}


class Tasklist(db.Model):
    __tablename__ = "tasklists"

    id = db.Column(db.Integer, primary_key=True)

    # Basic Info
    title = db.Column(db.String(64), nullable=False)
    creator_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    household_id = db.Column(db.Integer, db.ForeignKey("households.id"), nullable=True)
    all_members = db.Column(db.Boolean, default=True, nullable=False)
    created_at = db.Column(db.DateTime, server_default=db.func.now())
    updated_at = db.Column(db.DateTime, server_default=db.func.now(), onupdate=db.func.now())

    # Appearance
    icon = db.Column(db.String(120), nullable=True)
    color = db.Column(db.String(7), default="#15aabf")
    view_mode = db.Column(db.String(20), default=ViewMode.DETAILED.value)

    # Defaults
    default_sort_order = db.Column(db.String(30), nullable=False, server_default="manual", default="manual")
    default_filters = db.Column(
        db.JSON,
        nullable=False,
        default=lambda: DEFAULT_TASKLIST_FILTERS.copy()
    )
 
    # List status
    is_archived = db.Column(db.Boolean, default=False, nullable=False)
    archived_by = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    archived_date = db.Column(db.DateTime, nullable=True)

    # Layout
    show_completed = db.Column(db.Boolean, default=False)
    new_item_position = db.Column(db.String(10), default=NewItemPosition.BOTTOM.value)

    # Relationships
    tasks = db.relationship(
        "Task",
        back_populates="tasklist",
        cascade="all, delete-orphan"
    )
    user = db.relationship(
        "User", 
        foreign_keys=[creator_id],  # This tells Tasklist which FK to use for 'owner'
        back_populates="tasklists" # Use back_populates instead of backref for clarity
    )
    household = db.relationship("Household", back_populates="tasklists")
    member_links = db.relationship(
        "TasklistMember", 
        back_populates="tasklist", 
        cascade="all, delete-orphan", 
        lazy="selectin"
    )
    members = db.relationship(
        "User", 
        secondary=lambda: TasklistMember.__table__, 
        back_populates="lists_participating", 
        lazy="selectin", 
        viewonly=True
    )
    archiver = db.relationship("User", foreign_keys=[archived_by], back_populates="archived_lists")

    __table_args__ = (
        # Unique title per owner
        Index("ix_tasklists_creator_id", "creator_id"),
        Index("ix_tasklists_household_id", "household_id"),
    )

    @property
    def scope(self) -> str:
        return "user" if self.creator_id is not None else "household"

    def audience_user_ids(self):
        if self.household_id is not None:
            # FIX: Check the flag before returning everyone
            if self.all_members:
                return [m.id for m in (self.household.members or [])]
            
            # If not all members, return only the assigned ones
            return [link.user_id for link in self.member_links]

        # 1. Personal lists: Only the owner
        if self.creator_id is not None:
            return [self.creator_id]
    
        return []

    def is_private(self):
        """Restricted, and nobody but the creator is on it."""
        return not self.all_members and all(
            link.user_id == self.creator_id for link in self.member_links
        )

    def has_access(self, user):
        """Whether the user may see this list at all."""
        if user.household_id != self.household_id:
            return False
        if self.all_members or user.id == self.creator_id:
            return True
        if user.id in {link.user_id for link in self.member_links}:
            return True
        return self.household.admin_id == user.id and not self.is_private()

    def can_manage(self, user):
        """Whether the user may edit, archive, clear or delete this list."""
        if user.id == self.creator_id:
            return True
        return self.household.admin_id == user.id and self.has_access(user)

    def duplicate(self, mode: DuplicateMode = DuplicateMode.ALL_PRESERVE, *, creator_id=None):
        """
        Create a copy of this list based on the selected mode.

        Args:
            mode (DuplicateMode):
                - ONLY_UNCOMPLETE: Copy only uncompleted tasks.
                - ALL_PRESERVE: Copy all tasks, keeping their completion status.
                - ALL_RESET: Copy all tasks, but mark them all as uncompleted.
            creator_id: Who owns the copy, normally whoever duplicated it.
                Defaults to this list's creator.

        Tasks are copied column by column, so new Task columns are copied too
        (assignee, assigner, notes...) unless they're excluded below.
        """
        duplicate = Tasklist(
            title=f"{self.title} (Copy)",
            icon=self.icon,
            color=self.color,
            show_completed=self.show_completed,
            view_mode=self.view_mode,
            new_item_position=self.new_item_position,
            default_sort_order=self.default_sort_order,
            default_filters=deepcopy(self.default_filters) if self.default_filters else None,
            creator_id=creator_id or self.creator_id,
            household_id=self.household_id,
            all_members=self.all_members,
        )

        db.session.add(duplicate)
        db.session.flush()

        # Duplicate member assignments (if not all_members)
        if not self.all_members:
            for member_link in self.member_links:
                new_link = TasklistMember(
                    tasklist_id=duplicate.id,
                    user_id=member_link.user_id
                )
                db.session.add(new_link)

        # Duplicate tasks
        for task in self.tasks:
            is_completed = task.status == "completed"
            if mode == DuplicateMode.ONLY_UNCOMPLETE and is_completed:
                continue

            new_task = Task()
            for col in inspect(Task).columns:
                if col.key in {"id", "created_at", "updated_at", "list_id"}:
                    continue
                setattr(new_task, col.key, getattr(task, col.key))

            if mode == DuplicateMode.ALL_RESET and is_completed:
                new_task.status = "pending"
                new_task.completed_at = None
                new_task.completed_by_id = None

            new_task.list_id = duplicate.id
            db.session.add(new_task)

        return duplicate

    def to_dict(self):
        try:
            viewer = current_user
        except:
            viewer = self.user
        return {
            "id": self.id,
            "title": self.title,
            "icon": self.icon,
            "color": self.color,
            "showCompleted": self.show_completed,
            "viewMode": self.view_mode,
            "newItemPosition": self.new_item_position,
            "isArchived": self.is_archived,
            "archivedBy": {
                "id": self.archiver.id,
                "profileImg": self.archiver.profile_img, # Ensure this matches your User col name
                "firstName": self.archiver.first_name,
                "lastName": self.archiver.last_name
            } if self.is_archived and self.archiver else None,
            "archivedDate": self.archived_date.isoformat() if self.archived_date else None,
            "defaultSortOrder": self.default_sort_order,
            "defaultFilters": self.default_filters,
            "creatorId": self.creator_id,
            "householdId": self.household_id,
            "scope": self.scope,
            "allMembers": self.all_members,
            "memberIds": self.audience_user_ids(),
            "createdAt": self.created_at.isoformat() if self.created_at else None,
            "updatedAt": self.updated_at.isoformat() if self.updated_at else None,
            "tasks": [t.to_dict() for t in self.tasks],
            "isFeatured": self.id == viewer.featured_tasklist_id if (viewer and hasattr(viewer, 'featured_tasklist_id')) else False
        }

    def __repr__(self):
        return f"<Tasklist id={self.id} title={self.title!r} scope={self.scope} all_members={self.all_members}>"
