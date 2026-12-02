import type { NotificationItem } from "@/store";
import { getNotificationMessage } from "../../utils/notificationMessages";

type Props = {
    notification: NotificationItem;
}

export const Notification = ({ notification }: Props) => {
    return (
        <div className="notification-container">
            {getNotificationMessage(notification)}
        </div>
    )
}