import { Button } from "@mantine/core";
import { useNavigate } from "react-router-dom";


export const NotificationsDropdownFooter = () => {
    const navigate = useNavigate();
    return (
        <div className="notifications-dropdown--footer">
            <Button
                mt=".5rem"
                color="var(--primary)"
                w="100%"
                onClick={() => navigate("/notifications")}
            >
                View all
            </Button>
        </div>
    )
}