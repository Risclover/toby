import type { NotificationItem, NotificationType } from "@/store/notificationSlice";

export type NotificationCategory =
    | "tasks"
    | "tasklists"
    | "shopping_lists"
    | "events"
    | "reminders"
    | "announcements"
    | "household";

// Exhaustive: a new NotificationType won't compile until it has a category
const CATEGORY_BY_TYPE: Record<NotificationType, NotificationCategory> = {
    // Tasks
    task_assigned: "tasks",
    task_unassigned: "tasks",
    task_self_unassigned: "tasks",
    task_changed: "tasks",
    task_deleted: "tasks",
    task_completed: "tasks",
    task_reopened: "tasks",

    // Tasklists
    tasklist_assigned: "tasklists",
    tasklist_unassigned: "tasklists",
    tasklist_self_unassigned: "tasklists",
    tasklist_changed: "tasklists",
    tasklist_deleted: "tasklists",

    // Shopping lists
    shopping_list_assigned: "shopping_lists",
    shopping_list_unassigned: "shopping_lists",
    shopping_list_self_unassigned: "shopping_lists",
    shopping_list_changed: "shopping_lists",
    shopping_list_deleted: "shopping_lists",

    // Events
    event_assigned: "events",
    event_unassigned: "events",
    event_self_unassigned: "events",
    event_changed: "events",
    event_deleted: "events",

    // Reminders
    reminder_assigned: "reminders",

    // Announcements
    announcement_edited: "announcements",
    announcement_deleted: "announcements",

    // Household
    admin_changed: "household",
    admin_request: "household",
    admin_request_declined: "household",
    member_joined: "household",
    member_left: "household",
    member_removed: "household",
    user_removed: "household",
};

// What the user sees for each category
const CATEGORY_LABELS: Record<NotificationCategory, string> = {
    tasks: "Tasks",
    tasklists: "Tasklists",
    shopping_lists: "Shopping Lists",
    events: "Events",
    reminders: "Reminders",
    announcements: "Announcements",
    household: "Household",
};

// Unknown types (a newer server than this client) fall back to "household",
// the catch-all for news about the home itself
export const getNotificationCategory = (n: NotificationItem): NotificationCategory =>
    CATEGORY_BY_TYPE[n.type] ?? "household";

export const getNotificationCategoryLabel = (n: NotificationItem): string =>
    CATEGORY_LABELS[getNotificationCategory(n)];