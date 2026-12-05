import { useEffect, useState } from "react";

import {
  Box,
  Typography,
  Paper,
  Stack,
  Button,
  Chip,
  Divider,
  Tabs,
  Tab,
  CircularProgress,
  Alert,
} from "@mui/material";

import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import TaskAltOutlinedIcon from "@mui/icons-material/TaskAltOutlined";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import WorkOutlineOutlinedIcon from "@mui/icons-material/WorkOutlineOutlined";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import EventNoteOutlinedIcon from "@mui/icons-material/EventNoteOutlined";
import DoneAllOutlinedIcon from "@mui/icons-material/DoneAllOutlined";

import { USER_ROLES } from "../../config/navigation";

import {
  getAllNotifications,
  markNotificationAsRead,
  supportsNotifications,
  notifyNotificationsUpdated,
} from "../../services/notificationService";

// Map notification types to icons
const getNotificationIcon = (type) => {
  const normalizedType = type?.toLowerCase() || "";

  if (normalizedType.includes("task")) {
    return <TaskAltOutlinedIcon />;
  }

  if (
    normalizedType.includes("attendance") ||
    normalizedType.includes("overtime")
  ) {
    return <AccessTimeOutlinedIcon />;
  }

  if (
    normalizedType.includes("payroll") ||
    normalizedType.includes("salary") ||
    normalizedType.includes("finance")
  ) {
    return <AccountBalanceWalletOutlinedIcon />;
  }

  if (normalizedType.includes("project")) {
    return <WorkOutlineOutlinedIcon />;
  }

  if (
    normalizedType.includes("team") ||
    normalizedType.includes("member")
  ) {
    return <GroupsOutlinedIcon />;
  }

  if (normalizedType.includes("employee")) {
    return <PeopleAltOutlinedIcon />;
  }

  if (
    normalizedType.includes("leave") ||
    normalizedType.includes("request")
  ) {
    return <EventNoteOutlinedIcon />;
  }

  return <NotificationsNoneOutlinedIcon />;
};

// Convert API notification to UI notification
const formatNotification = (notification) => {
  const type = notification.type || notification.Type || "General";

  const createdAt =
    notification.createdAt || notification.CreatedAt;

  const date = createdAt ? new Date(createdAt) : null;

  return {
    id: notification.id ?? notification.Id,
    title: type,
    message: notification.message || notification.Message || "",
    category: type,
    time:
      date && !Number.isNaN(date.getTime())
        ? date.toLocaleString()
        : "Unknown date",
    read: notification.isRead ?? notification.IsRead ?? false,
    icon: getNotificationIcon(type),
  };
};

function Notifications({ role = USER_ROLES.MEMBER }) {
  const notificationsSupported = supportsNotifications(role);
  const [notifications, setNotifications] = useState([]);
  const [activeFilter, setActiveFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [updatingId, setUpdatingId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);

  // Fetch notifications whenever the role changes
  useEffect(() => {
    let ignore = false;

    const fetchNotifications = async () => {
      try {
        setLoading(true);
        setError("");
        setNotifications([]);
        setActiveFilter("All");

        if (!notificationsSupported) {
          setLoading(false);
          return;
        }

        const data = await getAllNotifications(role);

        if (ignore) return;

        const formattedNotifications = Array.isArray(data)
          ? data.map(formatNotification)
          : [];

        setNotifications(formattedNotifications);
      } catch (err) {
        if (ignore) return;

        console.error("Failed to fetch notifications:", err);

        setError(
          err.message || "Failed to load notifications. Please try again."
        );
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchNotifications();

    return () => {
      ignore = true;
    };
  }, [role, notificationsSupported]);

  const filters = [
    "All",
    ...new Set(
      notifications.map((notification) => notification.category)
    ),
  ];

  const unreadCount = notifications.filter(
    (notification) => !notification.read
  ).length;

  const filteredNotifications =
    activeFilter === "All"
      ? notifications
      : notifications.filter(
          (notification) => notification.category === activeFilter
        );

  // Mark one notification as read
  const markAsRead = async (id) => {
    try {
      setUpdatingId(id);
      setError("");

      await markNotificationAsRead(role, id);

      setNotifications((prev) =>
        prev.map((notification) =>
          notification.id === id
            ? { ...notification, read: true }
            : notification
        )
      );

      // Update unread badge in Sidebar and Topbar
      notifyNotificationsUpdated();
    } catch (err) {
      console.error("Failed to mark notification as read:", err);

      setError(
        err.message || "Failed to update notification. Please try again."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // Mark all unread notifications as read
  const markAllAsRead = async () => {
    const unreadNotifications = notifications.filter(
      (notification) => !notification.read
    );

    if (unreadNotifications.length === 0) return;

    try {
      setMarkingAll(true);
      setError("");

      const results = await Promise.allSettled(
        unreadNotifications.map((notification) =>
          markNotificationAsRead(role, notification.id)
        )
      );

      const successfulIds = unreadNotifications
        .filter((_, index) => results[index].status === "fulfilled")
        .map((notification) => notification.id);

      setNotifications((prev) =>
        prev.map((notification) =>
          successfulIds.includes(notification.id)
            ? { ...notification, read: true }
            : notification
        )
      );

      // Update unread badge if at least one notification was marked
      if (successfulIds.length > 0) {
        notifyNotificationsUpdated();
      }

      if (successfulIds.length !== unreadNotifications.length) {
        setError(
          "Some notifications could not be marked as read. Please try again."
        );
      }
    } catch (err) {
      console.error("Failed to mark all notifications as read:", err);

      setError(
        err.message || "Failed to update notifications. Please try again."
      );
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <Box>
      {/* Header */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={2}
        mb={3}
      >
        <Box>
          <Typography variant="h3" mb={0.5}>
            Notifications
          </Typography>

          <Typography color="text.secondary">
            Stay updated with your latest activities and announcements.
          </Typography>
        </Box>

        <Button
          variant="outlined"
          startIcon={<DoneAllOutlinedIcon />}
          onClick={markAllAsRead}
          disabled={unreadCount === 0 || markingAll || loading}
        >
          {markingAll ? "Updating..." : "Mark all as read"}
        </Button>
      </Stack>

      {/* Not available for this role */}
      {!notificationsSupported && (
        <Alert severity="info" sx={{ mb: 3 }}>
          Notifications are not available for this role yet. The backend only
          exposes notifications for the Admin, HR, Finance and Team Leader roles.
        </Alert>
      )}

      {/* Error Message */}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Notifications Summary */}
      <Paper
        elevation={0}
        sx={{
          p: 2.5,
          mb: 3,
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 3,
        }}
      >
        <Stack direction="row" alignItems="center" spacing={2}>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: 2,
              bgcolor: "secondary.light",
              color: "primary.main",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <NotificationsNoneOutlinedIcon />
          </Box>

          <Box>
            <Typography variant="h5">
              {unreadCount} Unread Notifications
            </Typography>

            <Typography variant="body2" color="text.secondary">
              You have {notifications.length} notifications in total.
            </Typography>
          </Box>
        </Stack>
      </Paper>

      {/* Notifications List */}
      <Paper
        elevation={0}
        sx={{
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 3,
          overflow: "hidden",
        }}
      >
        <Box sx={{ px: 2.5, pt: 2 }}>
          <Tabs
            value={activeFilter}
            onChange={(_, value) => setActiveFilter(value)}
            variant="scrollable"
            scrollButtons="auto"
          >
            {filters.map((filter) => (
              <Tab key={filter} label={filter} value={filter} />
            ))}
          </Tabs>
        </Box>

        <Divider />

        {loading ? (
          <Box
            sx={{
              py: 7,
              display: "flex",
              justifyContent: "center",
            }}
          >
            <CircularProgress />
          </Box>
        ) : filteredNotifications.length > 0 ? (
          filteredNotifications.map((notification, index) => (
            <Box key={notification.id}>
              <Stack
                direction="row"
                spacing={2}
                alignItems="flex-start"
                sx={{
                  p: 2.5,
                  bgcolor: notification.read
                    ? "background.paper"
                    : "rgba(37, 99, 235, 0.045)",
                }}
              >
                <Box
                  sx={{
                    width: 42,
                    height: 42,
                    flexShrink: 0,
                    borderRadius: 2,
                    bgcolor: "secondary.light",
                    color: "primary.main",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {notification.icon}
                </Box>

                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1}
                    flexWrap="wrap"
                    mb={0.5}
                  >
                    <Typography fontWeight={600}>
                      {notification.title}
                    </Typography>

                    {!notification.read && (
                      <Box
                        sx={{
                          width: 7,
                          height: 7,
                          borderRadius: "50%",
                          bgcolor: "secondary.main",
                        }}
                      />
                    )}
                  </Stack>

                  <Typography
                    variant="body2"
                    color="text.secondary"
                    mb={1}
                  >
                    {notification.message}
                  </Typography>

                  <Stack
                    direction="row"
                    spacing={1}
                    alignItems="center"
                    flexWrap="wrap"
                  >
                    <Chip
                      label={notification.category}
                      size="small"
                      variant="outlined"
                    />

                    <Typography variant="caption" color="text.secondary">
                      {notification.time}
                    </Typography>
                  </Stack>
                </Box>

                {!notification.read && (
                  <Button
                    size="small"
                    onClick={() => markAsRead(notification.id)}
                    disabled={updatingId === notification.id || markingAll}
                    sx={{ whiteSpace: "nowrap" }}
                  >
                    {updatingId === notification.id
                      ? "Updating..."
                      : "Mark as read"}
                  </Button>
                )}
              </Stack>

              {index !== filteredNotifications.length - 1 && <Divider />}
            </Box>
          ))
        ) : (
          <Box sx={{ py: 7, textAlign: "center" }}>
            <NotificationsNoneOutlinedIcon
              sx={{ fontSize: 42, color: "text.disabled", mb: 1 }}
            />

            <Typography fontWeight={600}>
              No notifications found
            </Typography>

            <Typography variant="body2" color="text.secondary">
              There are no notifications available at the moment.
            </Typography>
          </Box>
        )}
      </Paper>
    </Box>
  );
}

export default Notifications;