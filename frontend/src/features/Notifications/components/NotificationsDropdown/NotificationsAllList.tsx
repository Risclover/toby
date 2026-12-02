import { useGetNotificationsQuery } from "@/store";
import { getNotificationMessage } from "../../utils/notificationMessages";

export const NotificationsAllList = () => {
    const { data: notifications } = useGetNotificationsQuery();
    console.log('notifications:', notifications);
    return (
        <div>
            {notifications?.items.map(notification => <div>{getNotificationMessage(notification)}</div>)}
        </div>
    )
}