import type { NotificationItem, NotificationType } from "@/store";
import type { ReactNode } from "react";

// ---- HELPERS ----

const bold = (text: string) => <strong style={{ fontWeight: 500 }}>{text}</strong>;

// Actor is null when the person is gone (SET NULL on delete)
const who = (n: NotificationItem) => bold(n.actor?.displayName ?? "A former member");

// Household events may carry the person in the label rather than the actor
const person = (n: NotificationItem) => bold(n.actor?.displayName ?? n.entityLabel ?? "A former member");

const label = (n: NotificationItem, fallback: string) => bold(n.entityLabel ?? fallback);


// ---- BUILDERS ----

// "Sam assigned you to Dishes"  /  "Sam assigned you to 3 tasks"
const itemMessage = (verb: string, noun: string) => (n: NotificationItem): ReactNode =>
    n.count > 1
        ? <>{who(n)} {verb} {n.count} {noun}s</>
        : <>{who(n)} {verb} <span style={{ color: "var(--mantine-color-black-6)" }}>{label(n, `a ${noun}`)}</span></>;

// "Sara edited your announcement “Trash day…”"  /  "Sara deleted 3 of your announcements"
const announcementMessage = (verb: string) => (n: NotificationItem): ReactNode =>
    n.count > 1
        ? <>{who(n)} {verb} {n.count} of your announcements</>
        : <>{who(n)} {verb} your announcement “{label(n, "an announcement")}”</>;


// ---- MESSAGES ----

export const notificationMessages: Record<NotificationType, (n: NotificationItem) => ReactNode> = {
    // Tasks
    task_assigned: itemMessage("assigned you to a task:", "task"),
    task_unassigned: itemMessage("unassigned you from a task:", "task"),
    task_self_unassigned: itemMessage("unassigned themselves from a task:", "task"),
    task_changed: itemMessage("edited a task:", "task"),
    task_deleted: itemMessage("deleted a task:", "task"),
    task_completed: itemMessage("completed a task:", "task"),
    task_reopened: itemMessage("reopened a task:", "task"),

    // Tasklists
    tasklist_assigned: itemMessage("added you to a task list:", "task list"),
    tasklist_unassigned: itemMessage("removed you from a task list:", "task list"),
    tasklist_self_unassigned: itemMessage("unassigned themselves from a task list:", "task list"),
    tasklist_changed: itemMessage("edited a task list:", "task list"),
    tasklist_deleted: itemMessage("deleted a task list:", "task list"),

    // Shopping lists
    shopping_list_assigned: itemMessage("added you to", "shopping list"),
    shopping_list_unassigned: itemMessage("removed you from", "shopping list"),
    shopping_list_self_unassigned: itemMessage("unassigned themselves from", "shopping list"),
    shopping_list_changed: itemMessage("edited", "shopping list"),
    shopping_list_deleted: itemMessage("deleted", "shopping list"),

    // Events
    event_assigned: itemMessage("added you to an event:", "event"),
    event_unassigned: itemMessage("removed you from an event:", "event"),
    event_self_unassigned: itemMessage("unassigned themselves from an event:", "event"),
    event_changed: itemMessage("edited an event:", "event"),
    event_deleted: itemMessage("deleted an event:", "event"),

    // Reminders
    reminder_assigned: (n) =>
        n.count > 1
            ? <>{who(n)} set {n.count} reminders for you</>
            : <>{who(n)} set a reminder for you: {label(n, "a reminder")}</>,

    // Announcements
    announcement_edited: announcementMessage("edited"),
    announcement_deleted: announcementMessage("deleted"),

    // Household
    admin_request: (n) => <>{who(n)} asked you to become the admin of {label(n, "the household")}</>,
    admin_request_declined: (n) => <>{who(n)} declined to become the household admin</>,
    admin_changed: (n) => <>{label(n, "Someone")} is now the household admin</>,
    member_joined: (n) => <>{person(n)} joined the household</>,
    member_left: (n) => <>{person(n)} left the household</>,
    member_removed: (n) => <>{label(n, "A member")} was removed from the household</>,
    user_removed: (n) => <>You were removed from {label(n, "the household")}</>,
};


// ---- LOOKUP ----

// The only generic text: a safety net if the server sends a type this client doesn't know yet
export const getNotificationMessage = (n: NotificationItem): ReactNode => {
    const render = notificationMessages[n.type];
    return render ? render(n) : "You have a new notification";
};