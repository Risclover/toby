import { describe, it, expect } from "vitest";
import { formatBadgeCount, formatTimeAgo } from "../utils/notificationFormat";

describe("formatBadgeCount", () => {
    it("shows the count up to 20", () => {
        expect(formatBadgeCount(1)).toBe("1");
        expect(formatBadgeCount(20)).toBe("20");
    });

    it("caps above 20", () => {
        expect(formatBadgeCount(21)).toBe("20+");
        expect(formatBadgeCount(500)).toBe("20+");
    });
});

describe("formatTimeAgo", () => {
    const now = new Date("2026-11-14T12:00:00Z");
    const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();
    const MINUTE = 60_000;
    const HOUR = 60 * MINUTE;
    const DAY = 24 * HOUR;

    it("under a minute", () => {
        expect(formatTimeAgo(ago(30_000), now)).toBe("Just now");
    });

    it("minutes, hours, days", () => {
        expect(formatTimeAgo(ago(5 * MINUTE), now)).toBe("5m ago");
        expect(formatTimeAgo(ago(3 * HOUR), now)).toBe("3h ago");
        expect(formatTimeAgo(ago(2 * DAY), now)).toBe("2d ago");
    });

    it("a week or more shows a date", () => {
        expect(formatTimeAgo(ago(10 * DAY), now)).not.toContain("ago");
    });

    it("a future timestamp is treated as now", () => {
        expect(formatTimeAgo(ago(-5 * MINUTE), now)).toBe("Just now");
    });
});