import { useCallback, useEffect, useMemo, useState } from "react";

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
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  AccessTimeOutlined,
  DeleteOutlineRounded,
  EventAvailableOutlined,
  EventBusyOutlined,
  PersonOffOutlined,
  RestartAlt,
  SearchRounded,
  VisibilityOutlined,
} from "@mui/icons-material";

import AttendanceCheckInPanel from "../../../components/attendance/AttendanceCheckInPanel";
import DetailsDialog from "../../../components/common/DetailsDialog";
import PageHeader from "../../../components/common/PageHeader";
import StatCard from "../../../components/common/StatCard";
import adminService from "../../../services/adminService";
import { formatDate } from "../../../utils/formatters";
import { mapAttendanceRecord } from "../adminMappers";

const STATUS_FILTERS = [
  "All",
  "Present",
  "Late",
  "Very Late",
  "Absent",
  "On Leave",
  "Unpaid Absence",
  "Not reported",
];

const statusColor = (status) => {
  switch (status) {
    case "Present":
      return "success";

    case "Late":
    case "Very Late":
      return "warning";

    case "Absent":
    case "Unpaid Absence":
      return "error";

    case "On Leave":
      return "info";

    default:
      return "default";
  }
};

const panelStyle = {
  border: "1px solid #E8EDF5",
  borderRadius: 3,
};

export default function AdminAttendance({
  title = "Attendance Records",
  subtitle = "Review employee attendance and remove records that were logged by mistake.",
  notice = "Records come from the backend. Deleting a record is permanent and asks for confirmation first.",
  fetchRecords = adminService.getAttendanceRecords,
  fetchRecordById = adminService.getAttendanceRecordById,
  allowDelete = true,
  showSelfAttendance = true,
}) {
  const [records, setRecords] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("");

  const [selectedRecord, setSelectedRecord] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [detailsRecord, setDetailsRecord] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const openDetails = async (record) => {
    setDetailsRecord(record);
    setDetailsLoading(true);
    setDetailsError("");

    try {
      const details = await fetchRecordById(record.id);

      setDetailsRecord({ ...record, ...(details || {}) });
    } catch (detailsLoadError) {
      setDetailsError(
        detailsLoadError.message || "Failed to load the record details."
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const loadRecords = useCallback(async () => {
    setLoading(true);

    try {
      const response = await fetchRecords();

      setRecords((Array.isArray(response) ? response : []).map(mapAttendanceRecord));
      setError("");
    } catch (loadError) {
      console.error("Failed to load attendance records:", loadError);

      setRecords([]);
      setError(loadError.message || "Failed to load attendance records.");
    } finally {
      setLoading(false);
    }
  }, [fetchRecords]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadRecords();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadRecords]);

  const stats = useMemo(() => {
    const present = records.filter(
      (record) => record.statusLabel === "Present"
    ).length;

    const late = records.filter((record) =>
      ["Late", "Very Late"].includes(record.statusLabel)
    ).length;

    const absent = records.filter((record) =>
      ["Absent", "Unpaid Absence"].includes(record.statusLabel)
    ).length;

    return {
      total: records.length,
      present,
      late,
      absent,
    };
  }, [records]);

  const filteredRecords = useMemo(() => {
    const search = searchTerm.toLowerCase().trim();

    return records.filter((record) => {
      const matchesSearch =
        !search || record.username.toLowerCase().includes(search);

      const matchesStatus =
        statusFilter === "All" || record.statusLabel === statusFilter;

      const matchesDate = !dateFilter || record.date === dateFilter;

      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [records, searchTerm, statusFilter, dateFilter]);

  const handleResetFilters = () => {
    setSearchTerm("");
    setStatusFilter("All");
    setDateFilter("");
  };

  const handleDelete = async () => {
    if (!selectedRecord) return;

    setDeleting(true);

    try {
      await adminService.deleteAttendanceRecord(selectedRecord.id);

      setRecords((previous) =>
        previous.filter((record) => record.id !== selectedRecord.id)
      );

      setSnackbar({
        open: true,
        message: `Attendance record for ${selectedRecord.username} was deleted.`,
        severity: "success",
      });
    } catch (deleteError) {
      console.error("Failed to delete the attendance record:", deleteError);

      setSnackbar({
        open: true,
        message:
          deleteError.message || "Failed to delete the attendance record.",
        severity: "error",
      });
    } finally {
      setDeleting(false);
      setSelectedRecord(null);
    }
  };

  return (
    <Box sx={{ pb: 4 }}>
      <PageHeader
        title={title}
        subtitle={subtitle}
        action={
          <Button
            variant="outlined"
            startIcon={<RestartAlt />}
            onClick={loadRecords}
            disabled={loading}
            sx={{ borderRadius: 2, textTransform: "none", fontWeight: 700 }}
          >
            Refresh
          </Button>
        }
      />

      {showSelfAttendance && (
        <AttendanceCheckInPanel
          title="My Attendance Today"
          subtitle="Record your own check-in and check-out. The table below is the employee view."
          onChanged={loadRecords}
        />
      )}

      <Alert severity="info" sx={{ mb: 3, borderRadius: 2, alignItems: "center" }}>
        {notice}
      </Alert>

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
          title="Total Records"
          value={loading ? "..." : stats.total}
          subtitle="Attendance records returned"
          icon={<AccessTimeOutlined />}
          color="#2563EB"
          bgColor="#EFF6FF"
        />

        <StatCard
          title="Present"
          value={loading ? "..." : stats.present}
          subtitle="Checked in on time"
          icon={<EventAvailableOutlined />}
          color="#16A34A"
          bgColor="#F0FDF4"
        />

        <StatCard
          title="Late"
          value={loading ? "..." : stats.late}
          subtitle="Late and very late arrivals"
          icon={<PersonOffOutlined />}
          color="#D97706"
          bgColor="#FFFBEB"
        />

        <StatCard
          title="Absent"
          value={loading ? "..." : stats.absent}
          subtitle="Absent and unpaid absence"
          icon={<EventBusyOutlined />}
          color="#DC2626"
          bgColor="#FEF2F2"
        />
      </Box>

      <Paper elevation={0} sx={{ ...panelStyle, p: { xs: 2, md: 2.5 } }}>
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={1.5}
          sx={{ mb: 2, justifyContent: "space-between", alignItems: { xs: "stretch", md: "center" }}}
        >
          <Box>
            <Typography sx={{ fontSize: 16, fontWeight: 800 }} color="#17365D">
              Attendance Records
            </Typography>

            <Typography color="text.secondary" sx={{ mt: 0.3, fontSize: 12}}>
              Filter by employee, status or date.
            </Typography>
          </Box>

          <Button
            size="small"
            startIcon={<RestartAlt />}
            onClick={handleResetFilters}
            sx={{ textTransform: "none", fontWeight: 600 }}
          >
            Reset Filters
          </Button>
        </Stack>

        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={1.5}
          sx={{ mb: 2 }}
        >
          <TextField
            size="small"
            placeholder="Search by employee name..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            sx={{ flex: 1, minWidth: 220 }}
            slotProps={{ input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRounded fontSize="small" />
                </InputAdornment>
              ),
            } }}
          />

          <TextField
            select
            size="small"
            label="Status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            sx={{ minWidth: 170 }}
          >
            {STATUS_FILTERS.map((status) => (
              <MenuItem key={status} value={status}>
                {status === "All" ? "All Statuses" : status}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            size="small"
            type="date"
            label="Date"
            value={dateFilter}
            onChange={(event) => setDateFilter(event.target.value)}
            sx={{ minWidth: 170 }}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </Stack>

        <Typography color="text.secondary" sx={{ mb: 1.5, fontSize: 12}}>
          Showing {filteredRecords.length} of {records.length} records
        </Typography>

        <TableContainer sx={{ overflowX: "auto" }}>
          <Table sx={{ minWidth: 820 }}>
            <TableHead>
              <TableRow sx={{ bgcolor: "#F8FAFC" }}>
                {["Employee", "Date", "Check in", "Check out", "Status", "Actions"].map(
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
                  <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={26} sx={{ color: "#17365D" }} />

                    <Typography
                      color="text.secondary"
                      sx={{ mt: 1.5, fontSize: 13}}
                    >
                      Loading attendance records...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                    <Alert
                      severity="error"
                      sx={{ textAlign: "left" }}
                      action={
                        <Button
                          color="inherit"
                          size="small"
                          onClick={loadRecords}
                          sx={{ textTransform: "none" }}
                        >
                          Retry
                        </Button>
                      }
                    >
                      {error}
                    </Alert>
                  </TableCell>
                </TableRow>
              ) : filteredRecords.length > 0 ? (
                filteredRecords.map((record) => (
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
                      <Stack direction="row" spacing={0.8} sx={{ alignItems: "center" }}>
                        <Chip
                          label={record.statusLabel}
                          size="small"
                          color={statusColor(record.statusLabel)}
                          sx={{ fontSize: 11, fontWeight: 600, minWidth: 78 }}
                        />

                        {record.isLeaveDay && (
                          <Chip
                            label="Leave day"
                            size="small"
                            variant="outlined"
                            sx={{ fontSize: 10, fontWeight: 600 }}
                          />
                        )}
                      </Stack>
                    </TableCell>

                    <TableCell>
                      <Stack direction="row" spacing={0.5}>
                        <Tooltip title="View details">
                          <IconButton
                            size="small"
                            onClick={() => openDetails(record)}
                            sx={{ color: "#2563EB" }}
                          >
                            <VisibilityOutlined fontSize="small" />
                          </IconButton>
                        </Tooltip>

                        {allowDelete && (
                          <Tooltip title="Delete record">
                            <IconButton
                              size="small"
                              onClick={() => setSelectedRecord(record)}
                              sx={{ color: "#DC2626" }}
                            >
                              <DeleteOutlineRounded fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                    <EventBusyOutlined
                      sx={{ fontSize: 35, color: "#CBD5E1", mb: 1 }}
                    />

                    <Typography sx={{ fontSize: 13 }} color="text.secondary">
                      {records.length === 0
                        ? "No attendance records have been recorded yet."
                        : "No records match your filters."}
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <DetailsDialog
        open={Boolean(detailsRecord)}
        onClose={() => setDetailsRecord(null)}
        title="Attendance record details"
        loading={detailsLoading}
        error={detailsError}
        fields={detailsRecord ? [
          { label: "Employee", value: detailsRecord.username },
          { label: "Date", value: formatDate(detailsRecord.date, "—") },
          { label: "Check in", value: detailsRecord.checkIn },
          { label: "Check out", value: detailsRecord.checkOut },
          { label: "Status", value: detailsRecord.statusLabel },
          { label: "Leave day", value: detailsRecord.isLeaveDay ? "Yes" : "No" },
          {
            label: "Cards",
            value: Array.isArray(detailsRecord.cards) && detailsRecord.cards.length > 0
              ? detailsRecord.cards
                  .map((card) => `${card.color || "Card"} (${formatDate(card.issuedAt, "—")})`)
                  .join(", ")
              : "None",
          },
        ] : []}
      />

      <Dialog
        open={Boolean(selectedRecord)}
        onClose={() => setSelectedRecord(null)}
        maxWidth="xs"
        fullWidth
        slotProps={{ paper: { sx: { borderRadius: 3 } } }}
      >
        <DialogTitle sx={{ color: "#17365D", fontWeight: 700 }}>
          Delete attendance record?
        </DialogTitle>

        <DialogContent dividers>
          <Typography sx={{ fontSize: 13 }} color="text.secondary">
            The record for {selectedRecord?.username || "this employee"} on{" "}
            {formatDate(selectedRecord?.date, "—")} will be deleted from the
            backend. This cannot be undone.
          </Typography>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setSelectedRecord(null)}
            sx={{ textTransform: "none" }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            color="error"
            onClick={handleDelete}
            disabled={deleting}
            sx={{ textTransform: "none", fontWeight: 700 }}
          >
            {deleting ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((previous) => ({ ...previous, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          severity={snackbar.severity}
          onClose={() => setSnackbar((previous) => ({ ...previous, open: false }))}
          sx={{ borderRadius: 2 }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
