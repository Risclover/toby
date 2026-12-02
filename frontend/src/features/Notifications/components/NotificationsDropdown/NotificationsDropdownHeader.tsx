import { MarkAllReadIcon } from "@/assets/icons/MarkAllReadIcon"
import { SettingsIcon } from "@/assets/icons/SettingsIcon"
import { Tooltip, ActionIcon } from "@mantine/core"

export const NotificationsDropdownHeader = () => {
    return (
        <div className="notifications-dropdown--header">
            <h1>Notifications</h1>
            <div className="notifications-dropdown--header-right">
                <Tooltip.Group openDelay={500} closeDelay={100}>
                    <Tooltip events={{ hover: true, focus: true, touch: true }} withArrow label="Mark all as read">
                        <ActionIcon variant="subtle" color="var(--primary)">
                            <MarkAllReadIcon color="var(--primary)" size="1.25rem" />
                        </ActionIcon>
                    </Tooltip>
                    <Tooltip events={{ hover: true, focus: true, touch: true }} withArrow label="Settings">
                        <ActionIcon color="var(--primary)" variant="subtle">
                            <SettingsIcon size="1.25rem" />
                        </ActionIcon>
                    </Tooltip>
                </Tooltip.Group>
            </div>
        </div>
    )
}