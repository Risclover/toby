import { BellIcon } from "@/assets/icons/BellIcon"
import { useGetUnseenCountQuery } from "@/store";
import { ActionIcon, Indicator, Popover } from "@mantine/core";
import { NotificationsDropdown } from "./NotificationsDropdown/NotificationsDropdown";
import "../styles/Notifications.css";

export const NotificationsBell = () => {
    const { data: notificationCount } = useGetUnseenCountQuery(undefined, { pollingInterval: 60_000 });
    const count = notificationCount?.count ?? 0;


    return (
        <Popover shadow="sm" withArrow>
            <Popover.Target>
                <Indicator label={count} size={16} color="red" offset={8} fw={500} showZero={false}>
                    <ActionIcon
                        variant="subtle"
                        size="lg"
                        radius="xl"
                        aria-label="Notifications"
                        color="#fff"
                        vars={() => ({ root: { "--ai-hover": "#222d53" } })}
                    >
                        <BellIcon color="white" size="1.25rem" />
                    </ActionIcon>
                </Indicator>
            </Popover.Target>
            <NotificationsDropdown />
        </Popover>
    )
}