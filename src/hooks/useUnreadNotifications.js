import { useEffect, useState } from "react";

import {
  getAllNotifications,
  NOTIFICATIONS_UPDATED_EVENT,
} from "../services/notificationService";

function useUnreadNotifications(role) {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let isActive = true;

    const fetchUnreadCount = async () => {
      try {
        const data = await getAllNotifications(role);

        if (!isActive) return;

        const count = Array.isArray(data)
          ? data.filter((item) => !(item.isRead ?? item.IsRead)).length
          : 0;

        setUnreadCount(count);
      } catch (error) {
        if (!isActive) return;

        console.error("Failed to fetch unread notifications:", error);
        setUnreadCount(0);
      }
    };

    const timeoutId = window.setTimeout(fetchUnreadCount, 0);

    window.addEventListener(
      NOTIFICATIONS_UPDATED_EVENT,
      fetchUnreadCount
    );

    return () => {
      isActive = false;
      window.clearTimeout(timeoutId);

      window.removeEventListener(
        NOTIFICATIONS_UPDATED_EVENT,
        fetchUnreadCount
      );
    };
  }, [role]);

  return unreadCount;
}

export default useUnreadNotifications;