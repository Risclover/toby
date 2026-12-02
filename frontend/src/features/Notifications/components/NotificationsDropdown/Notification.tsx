import { Tooltip, Text, Avatar } from "@mantine/core";
import { type NotificationItem, useAuthenticateQuery } from "@/store";
import { getNotificationMessage, formatTimeAgo, getNotificationLink } from "../../utils";

import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import advancedFormat from "dayjs/plugin/advancedFormat";
import { getNotificationCategory, getNotificationCategoryLabel } from "../../utils/notificationCategories";
import { useNavigate } from "react-router-dom";

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(advancedFormat);

type Props = {
    notification: NotificationItem;
}

export const Notification = ({ notification }: Props) => {
    const navigate = useNavigate();
    const { data: currentUser } = useAuthenticateQuery();
    const link = getNotificationLink(notification);

    return (
        <div className="notification--container" onClick={() => { if (link) navigate(link); }}>
            <div className="notification--actor-avatar">
                {notification.actor?.profileImg
                    ? <Avatar src={notification.actor.profileImg} size={30} mr=".5rem" />
                    : <Avatar color="initials" name={notification.actor?.displayName} />
                }
            </div>
            <div className="notification--header-text">
                <div className="notification--message">
                    <Text lh={1.2} w="fit-content" size="sm" fw={400} ff="var(--font-family-main)">
                        {getNotificationMessage(notification)}
                    </Text>
                </div>

                <div className="notification--timestamp-container">
                    <Tooltip
                        position="top-start"
                        fz={12}
                        offset={-1}
                        arrowOffset={20}
                        openDelay={600}
                        label={
                            dayjs(notification.createdAt)
                                .utc(currentUser.timezone)
                                .format("dddd, MMMM D, YYYY [at] h:mm:ss A z")
                        }
                        withArrow>
                        <Text w="fit-content" size="13px" c="dimmed" fw={400} ff="var(--font-family-main)">
                            <span className="notification--timestamp">
                                {formatTimeAgo(notification.createdAt)}
                            </span>
                        </Text>
                    </Tooltip>
                    <Text w="fit-content" size="13px" c="dimmed" fw={400} ff="var(--font-family-main)">
                        •
                    </Text>
                    <Text w="fit-content" size="13px" c="dimmed" fw={400} ff="var(--font-family-main)">
                        {getNotificationCategoryLabel(notification)}
                    </Text>
                </div>
            </div>
        </div>
    )
}