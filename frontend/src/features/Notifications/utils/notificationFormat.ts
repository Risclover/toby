// Badge text: the count up to 20, then "20+"
export const formatBadgeCount = (count: number): string => (count > 20 ? "20+" : String(count));

// "Just now", "5m ago", "3h ago", "2d ago", then a short date
export const formatTimeAgo = (iso: string, now: Date = new Date()): string => {
    const seconds = Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 1000));
    if (seconds < 60) return "Just now";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};