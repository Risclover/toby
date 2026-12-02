import base64
from datetime import datetime, timezone
from flask import Blueprint, jsonify, request
from flask_login import current_user, login_required
from sqlalchemy import and_, or_
from app.extensions import db
from app.models.notification import Notification
from app.services import NotificationService

notification_routes = Blueprint("notifications", __name__)

DEFAULT_LIMIT = 20
MAX_LIMIT = 100
BADGE_CAP = 21  # one past the 20 a badge shows, so the frontend can render "20+"


def _encode_cursor(notification):
    """Opaque, URL-safe bookmark: this row's (created_at, id)."""
    raw = f"{notification.created_at.isoformat()}|{notification.id}"
    return base64.urlsafe_b64encode(raw.encode()).decode()


def _decode_cursor(cursor):
    """Inverse of _encode_cursor. Raises ValueError if the cursor is malformed."""
    created_at, notification_id = base64.urlsafe_b64decode(cursor.encode()).decode().split("|")
    return datetime.fromisoformat(created_at), int(notification_id)


def _is_true(value):
    """Query-string flag: "true" or "1" (any case) is true, anything else, or missing, is false."""
    return (value or "").lower() in ("true", "1")


def _get_my_notification(notification_id):
    """The notification, only if it belongs to the current user."""
    return Notification.query.filter_by(
        id=notification_id, recipient_id=current_user.id
    ).first()


def _my_unread():
    """The current user's unread notifications, as a query to build on."""
    return Notification.query.filter(
        Notification.recipient_id == current_user.id,
        Notification.read_at.is_(None),
    )


@notification_routes.route("", methods=["GET"])
@login_required
def get_notifications():
    """A page of the current user's notifications, newest first.

    ?unread=true limits the list to unread ones. Pagination works the same either way.
    """
    NotificationService.prune_read(current_user.id)
    db.session.commit()

    limit = request.args.get("limit", default=DEFAULT_LIMIT, type=int)
    limit = max(1, min(limit, MAX_LIMIT))
    cursor = request.args.get("cursor")

    query = (
        Notification.query
        .filter_by(recipient_id=current_user.id)
        .order_by(Notification.created_at.desc(), Notification.id.desc())
    )

    if _is_true(request.args.get("unread")):
        query = query.filter(Notification.read_at.is_(None))

    if cursor:
        try:
            cursor_created_at, cursor_id = _decode_cursor(cursor)
        except ValueError:
            return jsonify({"error": "Invalid cursor"}), 400
        query = query.filter(or_(
            Notification.created_at < cursor_created_at,
            and_(Notification.created_at == cursor_created_at, Notification.id < cursor_id),
        ))

    rows = query.limit(limit + 1).all()      # one extra row, to know if there's a next page
    has_next = len(rows) > limit
    rows = rows[:limit]
    next_cursor = _encode_cursor(rows[-1]) if has_next else None

    return jsonify({"items": [n.to_dict() for n in rows], "nextCursor": next_cursor}), 200


@notification_routes.route("/unseen-count", methods=["GET"])
@login_required
def get_unseen_count():
    """For the bell: unread notifications that arrived since the list was last opened."""
    query = _my_unread()

    last_seen = current_user.notifications_last_seen_at
    if last_seen is not None:
        query = query.filter(Notification.created_at > last_seen)

    count = query.limit(BADGE_CAP).count()
    return jsonify({"count": count}), 200


@notification_routes.route("/unread-count", methods=["GET"])
@login_required
def get_unread_count():
    """For the Unread tab: every unread notification, whether or not the list was opened."""
    count = _my_unread().limit(BADGE_CAP).count()
    return jsonify({"count": count}), 200


@notification_routes.route("/seen", methods=["POST"])
@login_required
def mark_seen():
    """Clears the bell badge. Does not mark any notification as read."""
    current_user.notifications_last_seen_at = datetime.now(timezone.utc)
    db.session.commit()
    return jsonify({"lastSeenAt": current_user.notifications_last_seen_at.isoformat()}), 200


@notification_routes.route("/<int:notification_id>/read", methods=["POST"])
@login_required
def mark_read(notification_id):
    notification = _get_my_notification(notification_id)
    if notification is None:
        return jsonify({"error": "Notification not found"}), 404

    if notification.read_at is None:
        notification.read_at = datetime.now(timezone.utc)
        db.session.commit()
    return jsonify(notification.to_dict()), 200


@notification_routes.route("/<int:notification_id>/unread", methods=["POST"])
@login_required
def mark_unread(notification_id):
    notification = _get_my_notification(notification_id)
    if notification is None:
        return jsonify({"error": "Notification not found"}), 404

    notification.read_at = None
    db.session.commit()
    return jsonify(notification.to_dict()), 200


@notification_routes.route("/read-all", methods=["POST"])
@login_required
def mark_all_read():
    updated = (
        _my_unread()
        .update({"read_at": datetime.now(timezone.utc)}, synchronize_session=False)
    )
    db.session.commit()
    return jsonify({"updated": updated}), 200