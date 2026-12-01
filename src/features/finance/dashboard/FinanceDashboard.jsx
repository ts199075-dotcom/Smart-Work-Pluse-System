
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Grid,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import {
  AccountBalanceWallet,
  NotificationsActive,
  Payments,
  ArrowForward,
  ReceiptLong,
  AccessTime,
  CardGiftcard,
  Refresh,
  Groups,
  TrendingUp,
} from "@mui/icons-material";

import financeService from "../services/financeService";

const financeModules = [
  {
    title: "Salaries",
    description: "Set and manage employee basic salaries.",
    path: "/salaries",
    icon: <Groups />,
    color: "#2563EB",
    background: "#EFF6FF",
  },
  {
    title: "Payroll",
    description: "Review payroll records and employee payslips.",
    path: "/payroll",
    icon: <ReceiptLong />,
    color: "#7C3AED",
    background: "#F5F3FF",
  },
  {
    title: "Overtime",
    description: "Review overtime sessions and payment details.",
    path: "/overtime",
    icon: <AccessTime />,
    color: "#D97706",
    background: "#FFFBEB",
  },
  {
    title: "Fines & Rewards",
    description: "Review employee fines and reward balances.",
    path: "/fines-rewards",
    icon: <CardGiftcard />,
    color: "#059669",
    background: "#ECFDF5",
  },
  {
    title: "Notifications",
    description: "Stay updated with finance-related notifications.",
    path: "/notifications",
    icon: <NotificationsActive />,
    color: "#DB2777",
    background: "#FDF2F8",
  },
];

function FinanceDashboard() {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadNotifications = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await financeService.getNotifications();

      const data = Array.isArray(response)
        ? response
        : response?.data?.data ||
          response?.data ||
          response?.notifications ||
          [];

      setNotifications(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const unreadCount = notifications.filter(
    (item) => item.isRead === false || item.IsRead === false
  ).length;

  const stats = [
    {
      title: "Total Notifications",
      value: loading ? "..." : notifications.length,
      subtitle: "All finance notifications",
      icon: <NotificationsActive />,
      color: "#2563EB",
      background: "#EFF6FF",
    },
    {
      title: "Unread Notifications",
      value: loading ? "..." : unreadCount,
      subtitle: "Notifications requiring attention",
      icon: <Payments />,
      color: "#D97706",
      background: "#FFFBEB",
    },
    {
      title: "Finance Modules",
      value: "5",
      subtitle: "Available finance sections",
      icon: <AccountBalanceWallet />,
      color: "#059669",
      background: "#ECFDF5",
    },
  ];

  return (
    <Box
      sx={{
        p: { xs: 2, md: 3 },
        minHeight: "100%",
        bgcolor: "#F5F7FB",
      }}
    >
      {/* Header */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography
            variant="h4"
            fontWeight={800}
            color="#17365D"
          >
            Finance Dashboard
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 0.7 }}>
            Your central workspace for financial operations.
          </Typography>
        </Box>

        <Button
          variant="outlined"
          startIcon={<Refresh />}
          onClick={loadNotifications}
          disabled={loading}
          sx={{
            textTransform: "none",
            borderRadius: 2,
            borderColor: "#CBD5E1",
            color: "#17365D",
          }}
        >
          Refresh Data
        </Button>
      </Stack>

      {/* Error */}
      {error && (
        <Alert
          severity="error"
          sx={{ mb: 3, borderRadius: 2 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={loadNotifications}
            >
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {/* Statistics */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        {stats.map((stat) => (
          <Grid item xs={12} sm={6} md={4} key={stat.title}>
            <Card
              elevation={0}
              sx={{
                height: "100%",
                border: "1px solid #E2E8F0",
                borderRadius: 3,
              }}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  spacing={2}
                >
                  <Box>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      fontWeight={500}
                    >
                      {stat.title}
                    </Typography>

                    <Typography
                      variant="h4"
                      fontWeight={800}
                      color="#17365D"
                      sx={{ mt: 1 }}
                    >
                      {stat.value}
                    </Typography>

                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      {stat.subtitle}
                    </Typography>
                  </Box>

                  <Box
                    sx={{
                      width: 50,
                      height: 50,
                      borderRadius: 2.5,
                      bgcolor: stat.background,
                      color: stat.color,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    {stat.icon}
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Main Content */}
      <Grid container spacing={2.5}>
        {/* Finance Modules */}
        <Grid item xs={12} lg={8}>
          <Paper
            elevation={0}
            sx={{
              p: 3,
              height: "100%",
              border: "1px solid #E2E8F0",
              borderRadius: 3,
            }}
          >
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              sx={{ mb: 2.5 }}
            >
              <Box>
                <Typography
                  variant="h6"
                  fontWeight={800}
                  color="#17365D"
                >
                  Finance Operations
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  Select a module to manage its operations.
                </Typography>
              </Box>

              <TrendingUp sx={{ color: "#2563EB" }} />
            </Stack>

            <Grid container spacing={2}>
              {financeModules.map((module) => (
                <Grid item xs={12} sm={6} key={module.path}>
                  <Paper
                    variant="outlined"
                    sx={{
                      p: 2,
                      height: "100%",
                      borderRadius: 2.5,
                      borderColor: "#E2E8F0",
                      transition: "0.2s",
                      "&:hover": {
                        borderColor: module.color,
                        boxShadow: "0 4px 15px rgba(15, 23, 42, 0.06)",
                        transform: "translateY(-2px)",
                      },
                    }}
                  >
                    <Stack
                      direction="row"
                      alignItems="flex-start"
                      spacing={1.5}
                    >
                      <Box
                        sx={{
                          width: 42,
                          height: 42,
                          borderRadius: 2,
                          bgcolor: module.background,
                          color: module.color,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        {module.icon}
                      </Box>

                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography fontWeight={700} color="#17365D">
                          {module.title}
                        </Typography>

                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{ mt: 0.5, minHeight: 40 }}
                        >
                          {module.description}
                        </Typography>

                        <Button
                          size="small"
                          endIcon={<ArrowForward />}
                          onClick={() => navigate(module.path)}
                          sx={{
                            mt: 1,
                            px: 0,
                            textTransform: "none",
                            color: module.color,
                          }}
                        >
                          Open Module
                        </Button>
                      </Box>
                    </Stack>
                  </Paper>
                </Grid>
              ))}
            </Grid>
          </Paper>
        </Grid>

        {/* Notifications Overview */}
        <Grid item xs={12} lg={4}>
          <Paper
            elevation={0}
            sx={{
              p: 3,
              height: "100%",
              border: "1px solid #E2E8F0",
              borderRadius: 3,
            }}
          >
            <Box sx={{ mb: 2.5 }}>
              <Typography
                variant="h6"
                fontWeight={800}
                color="#17365D"
              >
                Notifications Overview
              </Typography>

              <Typography variant="body2" color="text.secondary">
                Your latest notification activity.
              </Typography>
            </Box>

            <Box
              sx={{
                p: 2.5,
                bgcolor: "#EFF6FF",
                borderRadius: 2.5,
                mb: 2,
              }}
            >
              <Typography variant="body2" color="#475569">
                Total Notifications
              </Typography>

              <Typography
                variant="h3"
                fontWeight={800}
                color="#17365D"
                sx={{ mt: 0.5 }}
              >
                {loading ? "..." : notifications.length}
              </Typography>
            </Box>

            <Box
              sx={{
                p: 2.5,
                bgcolor: "#FFFBEB",
                borderRadius: 2.5,
                mb: 3,
              }}
            >
              <Typography variant="body2" color="#475569">
                Unread Notifications
              </Typography>

              <Typography
                variant="h3"
                fontWeight={800}
                color="#B45309"
                sx={{ mt: 0.5 }}
              >
                {loading ? "..." : unreadCount}
              </Typography>
            </Box>

            <Button
              fullWidth
              variant="contained"
              endIcon={<ArrowForward />}
              onClick={() => navigate("/notifications")}
              sx={{
                bgcolor: "#17365D",
                borderRadius: 2,
                py: 1.2,
                textTransform: "none",
                "&:hover": {
                  bgcolor: "#102A4C",
                },
              }}
            >
              View All Notifications
            </Button>

            {loading && (
              <Stack
                direction="row"
                justifyContent="center"
                alignItems="center"
                spacing={1}
                sx={{ mt: 2 }}
              >
                <CircularProgress size={18} />
                <Typography variant="caption" color="text.secondary">
                  Loading notifications...
                </Typography>
              </Stack>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* Backend Information */}
      <Alert
        severity="info"
        sx={{ mt: 3, borderRadius: 2 }}
      >
        Notification statistics are loaded from the backend. Payroll,
        overtime, fines, and rewards pages currently use demonstration
        data where dedicated Finance APIs are not available.
      </Alert>
    </Box>
  );
}

export default FinanceDashboard;
