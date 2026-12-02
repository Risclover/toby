import { describe, it, expect } from "vitest";
import { getNotificationCategory } from "../utils/notificationCategories";
import { NOTIFICATION_TYPES, type NotificationItem } from "@/store";

const make = (type: NotificationItem["type"]): NotificationItem => ({
    id: 1,
    recipientId: 1,
    householdId: 1,
    actor: null,
    type,
    entityType: null,
    entityId: null,
    entityLabel: null,
    entityLabels: [],
    parentId: null,
    // note: null,
    count: 1,
    createdAt: "2026-12-02T00:00:00+00:00",
    readAt: null,
});

describe("getNotificationCategory", () => {
    it.each(NOTIFICATION_TYPES)("%s has a category", (type) => {
        expect(getNotificationCategory(make(type))).toBeTruthy();
    });

    it("prefix families", () => {
        expect(getNotificationCategory(make("task_completed"))).toBe("tasks");
        expect(getNotificationCategory(make("tasklist_changed"))).toBe("tasklists");
        expect(getNotificationCategory(make("shopping_list_deleted"))).toBe("shopping_lists");
        expect(getNotificationCategory(make("event_assigned"))).toBe("events");
        expect(getNotificationCategory(make("reminder_assigned"))).toBe("reminders");
        expect(getNotificationCategory(make("announcement_edited"))).toBe("announcements");
    });

    it("admin and member news is household", () => {
        expect(getNotificationCategory(make("admin_request"))).toBe("household");
        expect(getNotificationCategory(make("member_joined"))).toBe("household");
        expect(getNotificationCategory(make("user_removed"))).toBe("household");
    });

    it("unknown type falls back to household", () => {
        expect(getNotificationCategory(make("brand_new_type" as NotificationItem["type"]))).toBe("household");
    });
});