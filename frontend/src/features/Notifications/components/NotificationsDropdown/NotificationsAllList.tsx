import { useGetNotificationsQuery } from "@/store";
import { getNotificationMessage } from "../../utils";
import { Notification } from "./Notification";

export const NotificationsAllList = () => {
    const { data: notifications } = useGetNotificationsQuery();

    return (
        <div>
            {notifications?.items.map(notification =>
                <Notification key={notification.id} notification={notification} />
            )}
        </div>
    )
}