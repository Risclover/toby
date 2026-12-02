import { useGetNotificationsQuery } from "@/store";
import { getNotificationMessage } from "../../utils/notificationMessages";
import { Notification } from "./Notification";

export const NotificationsUnreadList = () => {
    const { data: unreadNotifications } = useGetNotificationsQuery({ unread: true });

    return (
        <div>
            {unreadNotifications?.items.map(notification => <Notification notification={notification} />)}
        </div>
    )
}