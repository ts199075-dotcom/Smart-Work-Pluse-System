import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";

import {
  AccessTimeOutlined,
  CardMembershipOutlined,
  EventAvailableOutlined,
  NotificationsNoneOutlined,
  PersonAddAltOutlined,
  PersonOffOutlined,
  RestartAlt,
} from "@mui/icons-material";

import PageHeader from "../../../components/common/PageHeader";
import EmployeeCreateForm from "../../../components/common/EmployeeCreateForm";
import StatCard from "../../../components/common/StatCard";
import hrService from "../../../services/hrService";
import { getAllNotifications } from "../../../services/notificationService";
import { formatDate } from "../../../utils/formatters";
import { mapAttendanceRecord } from "../../admin/adminMappers";

const panelStyle = {
  border: "1px solid #E8EDF5",
  borderRadius: 3,
};

const getToday = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${now.getFullYear()}-${month}-${day}`;
};

const statusColor = (status) => {
  if (status === "Present") return "success";
  if (["Late", "Verylate"].includes(status)) return "warning";
  if (["Absent", "UnpaidAbsence"].includes(status)) return "error";
  if (status === "OnLeave") return "info";

  return "default";
};

export default function HRDashboard() {
  const navigate = useNavigate();

  const [records, setRecords] = useState([]);
  const [cards, setCards] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [addDialogOpen, setAddDialogOpen] = useState(false);

  const loadDashboard = async () => {
    setLoading(true);

    try {
      const [recordsResponse, cardsResponse, notificationsResponse] =
        await Promise.all([
          hrService.getAttendanceRecords(),
          hrService.getCards(),
          getAllNotifications("hr"),
        ]);

      setRecords(
        (Array.isArray(recordsResponse) ? recordsResponse : []).map(
          mapAttendanceRecord
        )
      );
      setCards(Array.isArray(cardsResponse) ? cardsResponse : []);
      setNotifications(
        Array.isArray(notificationsResponse) ? notificationsResponse : []
      );
      setError("");
    } catch (loadError) {
      console.error("Failed to load the HR dashboard:", loadError);

      setRecords([]);
      setCards([]);
      setNotifications([]);
      setError(loadError.message || "Failed to load the HR dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDashboard();
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  const stats = useMemo(() => {
    const today = getToday();
    const todayRecords = records.filter((record) => record.date === today);

    return {
      todayTotal: todayRecords.length,
      present: todayRecords.filter(
        (record) => record.statusLabel === "Present"
      ).length,
      lateOrAbsent: todayRecords.filter((record) =>
        ["Late", "Verylate", "Absent", "UnpaidAbsence"].includes(
          record.statusLabel
        )
      ).length,
      activeCards: cards.filter((card) => card.status === "Active").length,
      unread: notifications.filter(
        (notification) => !(notification.isRead ?? notification.IsRead)
      ).length,
    };
  }, [records, cards, notifications]);

  const recentRecords = useMemo(
    () =>
      [...records]
        .sort((a, b) => String(b.date).localeCompare(String(a.date)))
        .slice(0, 6),
    [records]
  );

  return (
    <Box sx={{ pb: 4 }}>
      <PageHeader
        title="HR Dashboard"
        subtitle="Attendance, cards and notifications at a glance."
        action={
          <Stack direction="row" spacing={1.5}>
            <Button
              variant="outlined"
              startIcon={<RestartAlt />}
              onClick={loadDashboard}
              disabled={loading}
              sx={{ borderRadius: 2, textTransform: "none", fontWeight: 700 }}
            >
              Refresh
            </Button>

            <Button
              variant="contained"
              startIcon={<PersonAddAltOutlined />}
              onClick={() => setAddDialogOpen(true)}
              sx={{ borderRadius: 2, textTransform: "none", fontWeight: 700 }}
            >
              Add Employee
            </Button>
          </Stack>
        }
      />

      <Alert severity="info" sx={{ mb: 3, borderRadius: 2, alignItems: "center" }}>
        These numbers come from the backend. Employee counts and payroll are not
        shown here because those endpoints are role-gated: ShowAllMembers is
        Admin only, and every payroll endpoint is Admin or Finance only. Overtime
        requests are live on the Overtime page, and there is no leave endpoint on
        the backend at all.
      </Alert>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 3, borderRadius: 2 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={loadDashboard}
              sx={{ textTransform: "none" }}
            >
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, 1fr)",
            lg: "repeat(4, 1fr)",
          },
          gap: 2,
          mb: 3,
        }}
      >
        <StatCard
          title="Records Today"
          value={loading ? "..." : stats.todayTotal}
          subtitle="Attendance records for today"
          icon={<AccessTimeOutlined />}
          color="#2563EB"
          bgColor="#EFF6FF"
        />

        <StatCard
          title="Present Today"
          value={loading ? "..." : stats.present}
          subtitle="Checked in on time"
          icon={<EventAvailableOutlined />}
          color="#16A34A"
          bgColor="#F0FDF4"
        />

        <StatCard
          title="Late or Absent Today"
          value={loading ? "..." : stats.lateOrAbsent}
          subtitle="Late, very late or absent"
          icon={<PersonOffOutlined />}
          color="#D97706"
          bgColor="#FFFBEB"
        />

        <StatCard
          title="Active Cards"
          value={loading ? "..." : stats.activeCards}
          subtitle="Cards still counting"
          icon={<CardMembershipOutlined />}
          color="#7C3AED"
          bgColor="#F5F3FF"
        />
      </Box>

      <Paper elevation={0} sx={{ ...panelStyle, p: { xs: 2, md: 2.5 } }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          sx={{ mb: 2, justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" }}}
        >
          <Box>
            <Typography sx={{ fontSize: 16, fontWeight: 800 }} color="#17365D">
              Latest Attendance
            </Typography>

            <Typography color="text.secondary" sx={{ mt: 0.3, fontSize: 12}}>
              The most recent records returned by the backend.
            </Typography>
          </Box>

          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <Chip
              icon={<NotificationsNoneOutlined />}
              label={`${loading ? "..." : stats.unread} unread notifications`}
              size="small"
              variant="outlined"
              onClick={() => navigate("/notifications")}
              sx={{ fontWeight: 600 }}
            />

            <Button
              size="small"
              onClick={() => navigate("/attendance")}
              sx={{ textTransform: "none", fontWeight: 600 }}
            >
              View all
            </Button>
          </Stack>
        </Stack>

        <TableContainer sx={{ overflowX: "auto" }}>
          <Table sx={{ minWidth: 640 }}>
            <TableHead>
              <TableRow sx={{ bgcolor: "#F8FAFC" }}>
                {["Employee", "Date", "Check in", "Check out", "Status"].map(
                  (heading) => (
                    <TableCell
                      key={heading}
                      sx={{
                        fontWeight: 700,
                        fontSize: 12,
                        color: "#64748B",
                        borderBottom: "none",
                        py: 1.8,
                      }}
                    >
                      {heading}
                    </TableCell>
                  )
                )}
              </TableRow>
            </TableHead>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={26} sx={{ color: "#17365D" }} />

                    <Typography
                      color="text.secondary"
                      sx={{ mt: 1.5, fontSize: 13}}
                    >
                      Loading attendance...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : recentRecords.length > 0 ? (
                recentRecords.map((record) => (
                  <TableRow
                    key={record.id}
                    hover
                    sx={{ "&:last-child td": { borderBottom: 0 } }}
                  >
                    <TableCell sx={{ py: 1.8 }}>
                      <Typography sx={{ fontSize: 13, fontWeight: 700 }} color="#17365D">
                        {record.username}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Typography sx={{ fontSize: 12 }} color="text.secondary">
                        {formatDate(record.date, "—")}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Typography sx={{ fontSize: 12 }} color="text.secondary">
                        {record.checkIn}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Typography sx={{ fontSize: 12 }} color="text.secondary">
                        {record.checkOut}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Chip
                        label={record.statusLabel}
                        size="small"
                        color={statusColor(record.statusLabel)}
                        sx={{ fontSize: 11, fontWeight: 600, minWidth: 78 }}
                      />
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                    <Typography sx={{ fontSize: 13 }} color="text.secondary">
                      No attendance records have been recorded yet.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
      <Dialog
        open={addDialogOpen}
        onClose={() => setAddDialogOpen(false)}
        maxWidth="md"
        fullWidth
        slotProps={{ paper: { sx: { borderRadius: 3 } } }}
      >
        <DialogTitle sx={{ color: "#17365D", fontWeight: 700 }}>
          Add Employee
        </DialogTitle>

        <DialogContent dividers>
          <EmployeeCreateForm onSuccess={loadDashboard} />
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setAddDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
