import { apiSlice } from "./apiSlice";

// One list is the source of truth. The union type and the tests both derive from it.
// Keep it in sync with NotificationType in app/models/notification.py.
export const NOTIFICATION_TYPES = [
    // Events
    "event_assigned", "event_unassigned", "event_changed", "event_deleted", "event_self_unassigned",
    // Tasklists
    "tasklist_assigned", "tasklist_unassigned", "tasklist_deleted", "tasklist_changed", "tasklist_self_unassigned",
    // Tasks
    "task_assigned", "task_unassigned", "task_self_unassigned", "task_changed", "task_deleted", "task_completed", "task_reopened",
    // Shopping lists
    "shopping_list_assigned", "shopping_list_unassigned", "shopping_list_deleted", "shopping_list_changed", "shopping_list_self_unassigned",
    // Reminders
    "reminder_assigned",
    // Announcements
    "announcement_edited", "announcement_deleted",
    // Household
    "admin_changed", "admin_request", "admin_request_declined", "member_joined", "member_left", "member_removed", "user_removed",
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export type NotificationEntity =
    | "task" | "event" | "shopping_list" | "tasklist" | "user" | "reminder" | "announcement";

export interface NotificationActor {
    id: number;
    displayName: string;
    profileImg: string | null;
}

export interface NotificationItem {
    id: number;
    recipientId: number;
    householdId: number;
    actor: NotificationActor | null;
    type: NotificationType;
    entityType: NotificationEntity | null;
    entityId: number | null;
    entityLabel: string | null;
    entityLabels: string[];
    parentId: number | null;
    count: number;
    createdAt: string;
    readAt: string | null;
}

export interface NotificationPage {
    items: NotificationItem[];
    nextCursor: string | null;
}

type NotificationTag = { type: "Notification"; id: "LIST" | "COUNT" };

const LIST_TAG: NotificationTag = { type: "Notification", id: "LIST" };
const COUNT_TAG: NotificationTag = { type: "Notification", id: "COUNT" };

export const notificationSlice = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        getNotifications: builder.query<NotificationPage, { cursor?: string; limit?: number; unread?: boolean } | void>({
            query: (args) => ({
                url: "/notifications",
                params: args ?? undefined,
            }),
            providesTags: [LIST_TAG],
        }),

        getUnseenCount: builder.query<{ count: number }, void>({
            query: () => "/notifications/unseen-count",
            providesTags: [COUNT_TAG],
        }),

        getUnreadCount: builder.query<{ count: number }, void>({
            query: () => "/notifications/unread-count",
            providesTags: [COUNT_TAG],
        }),

        markNotificationsSeen: builder.mutation<{ lastSeenAt: string }, void>({
            query: () => ({ url: "/notifications/seen", method: "POST" }),
            invalidatesTags: [COUNT_TAG],
        }),

        markNotificationRead: builder.mutation<NotificationItem, number>({
            query: (id) => ({ url: `/notifications/${id}/read`, method: "POST" }),
            invalidatesTags: [LIST_TAG, COUNT_TAG],
        }),

        markNotificationUnread: builder.mutation<NotificationItem, number>({
            query: (id) => ({ url: `/notifications/${id}/unread`, method: "POST" }),
            invalidatesTags: [LIST_TAG, COUNT_TAG],
        }),

        markAllNotificationsRead: builder.mutation<{ updated: number }, void>({
            query: () => ({ url: "/notifications/read-all", method: "POST" }),
            invalidatesTags: [LIST_TAG, COUNT_TAG],
        }),
    }),
});

export const {
    useGetNotificationsQuery,
    useGetUnseenCountQuery,
    useGetUnreadCountQuery,
    useMarkNotificationsSeenMutation,
    useMarkNotificationReadMutation,
    useMarkNotificationUnreadMutation,
    useMarkAllNotificationsReadMutation,
} = notificationSlice;