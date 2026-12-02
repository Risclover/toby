import { Tooltip, ActionIcon } from "@mantine/core"
import { MarkAllReadIcon, SettingsIcon } from "@/assets"

export const NotificationsDropdownHeader = () => {
    return (
        <div className="notifications-dropdown--header">
            <h1>Notifications</h1>
            <div className="notifications-dropdown--header-right">
                <Tooltip.Group openDelay={500} closeDelay={100}>
                    <Tooltip
                        label="Mark all as read"
                        events={{ hover: true, focus: true, touch: true }}
                        withArrow
                    >
                        <ActionIcon variant="subtle" color="var(--primary)">
                            <MarkAllReadIcon color="var(--primary)" size="1.25rem" />
                        </ActionIcon>
                    </Tooltip>
                    <Tooltip
                        label="Settings"
                        events={{ hover: true, focus: true, touch: true }}
                        withArrow
                    >
                        <ActionIcon color="var(--primary)" variant="subtle">
                            <SettingsIcon size="1.25rem" />
                        </ActionIcon>
                    </Tooltip>
                </Tooltip.Group>
            </div>
        </div>
    )
}