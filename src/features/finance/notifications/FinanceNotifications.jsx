
import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import {
  NotificationsActive,
  Refresh,
  MarkEmailRead,
} from "@mui/icons-material";

import financeService from "../services/financeService";

function FinanceNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedNotification, setSelectedNotification] = useState(null);

  // Handles common API response wrappers.
  const unwrapResponse = (response) => {
    let result = response;

    for (let i = 0; i < 3; i++) {
      if (result?.data !== undefined) {
        result = result.data;
      } else {
        break;
      }
    }

    return result;
  };

  const getNotificationId = (item) =>
    item?.id ??
    item?.Id ??
    item?.notificationId ??
    item?.NotificationId;

  const loadNotifications = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await financeService.getNotifications();
      const data = unwrapResponse(response);

      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.notifications)
          ? data.notifications
          : Array.isArray(data?.items)
            ? data.items
            : [];

      setNotifications(list);
    } catch (err) {
      setError(err.message || "Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const openNotification = async (notification) => {
    const id = getNotificationId(notification);

    if (id == null) {
      setError("This notification does not have a valid ID.");
      return;
    }

    try {
      setError("");

      // Backend endpoint also marks the notification as read.
      const response = await financeService.getNotificationById(id);
      const updated = unwrapResponse(response);

      setSelectedNotification(
        updated && typeof updated === "object"
          ? updated
          : notification
      );

      setNotifications((previous) =>
        previous.map((item) =>
          getNotificationId(item) === id
            ? { ...item, isRead: true, IsRead: true }
            : item
        )
      );
    } catch (err) {
      setError(err.message || "Unable to open this notification.");
    }
  };

  const getMessage = (item) =>
    item?.message ||
    item?.Message ||
    item?.content ||
    item?.Content ||
    "Notification";

  const getDate = (item) => {
    const value =
      item?.createdAt ||
      item?.CreatedAt ||
      item?.date ||
      item?.Date;

    if (!value) return "Date unavailable";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? "Date unavailable"
      : date.toLocaleString();
  };

  const isRead = (item) =>
    item?.isRead === true || item?.IsRead === true;

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant="h4" fontWeight={800} color="#172B4D">
            Finance Notifications
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            View and manage your finance notifications.
          </Typography>
        </Box>

        <Button
          variant="outlined"
          startIcon={<Refresh />}
          onClick={loadNotifications}
          sx={{ textTransform: "none", borderRadius: 2 }}
        >
          Refresh
        </Button>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Paper
        elevation={0}
        sx={{
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 3,
          overflow: "hidden",
        }}
      >
        {loading ? (
          <Stack alignItems="center" justifyContent="center" sx={{ py: 7 }}>
            <CircularProgress />
          </Stack>
        ) : notifications.length === 0 ? (
          <Stack alignItems="center" spacing={1.5} sx={{ py: 7 }}>
            <NotificationsActive sx={{ fontSize: 45, color: "#94A3B8" }} />
            <Typography fontWeight={600}>
              No notifications yet
            </Typography>
            <Typography color="text.secondary" variant="body2">
              New finance updates will appear here.
            </Typography>
          </Stack>
        ) : (
          <Stack
            divider={
              <Box
                sx={{
                  borderBottom: "1px solid",
                  borderColor: "divider",
                }}
              />
            }
          >
            {notifications.map((item, index) => {
              const id = getNotificationId(item) ?? index;

              return (
                <Box
                  key={id}
                  sx={{
                    p: 2.5,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 2,
                    bgcolor: isRead(item)
                      ? "background.paper"
                      : "#F8FAFF",
                    flexWrap: "wrap",
                  }}
                >
                  <Stack direction="row" spacing={2} alignItems="flex-start">
                    <NotificationsActive
                      sx={{
                        color: isRead(item) ? "#94A3B8" : "#2563EB",
                        mt: 0.3,
                      }}
                    />

                    <Box>
                      <Typography fontWeight={600} color="#172B4D">
                        {getMessage(item)}
                      </Typography>

                      <Typography variant="caption" color="text.secondary">
                        {getDate(item)}
                      </Typography>
                    </Box>
                  </Stack>

                  <Stack direction="row" spacing={1} alignItems="center">
                    <Chip
                      size="small"
                      label={isRead(item) ? "Read" : "Unread"}
                      color={isRead(item) ? "default" : "primary"}
                      variant={isRead(item) ? "outlined" : "filled"}
                    />

                    <Button
                      size="small"
                      onClick={() => openNotification(item)}
                      startIcon={<MarkEmailRead />}
                      sx={{ textTransform: "none" }}
                    >
                      View
                    </Button>
                  </Stack>
                </Box>
              );
            })}
          </Stack>
        )}
      </Paper>

      {selectedNotification && (
        <Paper
          elevation={0}
          sx={{
            mt: 3,
            p: 3,
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 3,
          }}
        >
          <Typography variant="h6" fontWeight={700} color="#172B4D">
            Notification Details
          </Typography>

          <Typography sx={{ mt: 1 }}>
            {getMessage(selectedNotification)}
          </Typography>

          <Typography variant="caption" color="text.secondary">
            {getDate(selectedNotification)}
          </Typography>

          <Button
            sx={{ mt: 2, textTransform: "none" }}
            onClick={() => setSelectedNotification(null)}
          >
            Close
          </Button>
        </Paper>
      )}
    </Box>
  );
}

export default FinanceNotifications;
