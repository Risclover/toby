import { Badge, Popover, Tabs } from "@mantine/core";
import { NotificationsDropdownHeader } from "./NotificationsDropdownHeader";
import { NotificationsDropdownFooter } from "./NotificationsDropdownFooter";
import { NotificationsAllList } from "./NotificationsAllList";
import { NotificationsUnreadList } from "./NotificationsUnreadList";
import { useGetUnreadCountQuery } from "@/store";

export const NotificationsDropdown = () => {
    const { data: unreadCount } = useGetUnreadCountQuery(undefined, { pollingInterval: 60_000 });
    const count = unreadCount?.count ?? 0;

    return (
        <Popover.Dropdown w={400} mah={600} style={{ overflowY: "auto" }}>
            <NotificationsDropdownHeader />
            <Tabs defaultValue="unread" color="var(--primary)" radius="sm">
                <Tabs.List>
                    <Tabs.Tab value="all">All</Tabs.Tab>
                    <Tabs.Tab
                        value="unread"
                        rightSection={
                            count > 0 && (
                                <Badge
                                    ml="-5px"
                                    size="sm"
                                    fz={12}
                                    color="gray.1"
                                    fw={500}
                                    autoContrast
                                    style={{ cursor: "pointer" }}
                                >
                                    {count > 20 ? "20+" : count}
                                </Badge>
                            )
                        }>
                        Unread
                    </Tabs.Tab>
                </Tabs.List>
                <Tabs.Panel value="all" pt={10}>
                    <NotificationsAllList />
                </Tabs.Panel>
                <Tabs.Panel value="unread" pt={10}>
                    <NotificationsUnreadList />
                </Tabs.Panel>
            </Tabs>
            <NotificationsDropdownFooter />
        </Popover.Dropdown >
    )
}