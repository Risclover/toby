import { Notification } from "./Notification";
import { useGetNotificationsQuery } from "@/store";

export const NotificationsUnreadList = () => {
    const { data: unreadNotifications } = useGetNotificationsQuery({ unread: true });

    return (
        <div className="notifications--container">
            {unreadNotifications?.items.map(notification =>
                <Notification key={notification.id} notification={notification} />
            )}
        </div>
    )
}