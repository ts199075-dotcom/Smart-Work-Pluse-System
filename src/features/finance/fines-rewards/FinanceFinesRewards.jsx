import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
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
  Add,
  AccountBalanceWallet,
  CardGiftcard,
  Search,
  TrendingDown,
  TrendingUp,
  RestartAlt,
} from "@mui/icons-material";

import financeService from "../../../services/financeService";
import { formatDate } from "../../../utils/formatters";

const initialRewards = [
  {
    id: 1,
    employee: "Ahmed Mohamed",
    amount: 1000,
    usedAmount: 300,
    claimed: false,
    date: "2026-11-22",
  },
  {
    id: 2,
    employee: "Sara Ali",
    amount: 750,
    usedAmount: 750,
    claimed: true,
    date: "2026-11-19",
  },
  {
    id: 3,
    employee: "Omar Hassan",
    amount: 500,
    usedAmount: 0,
    claimed: false,
    date: "2026-11-16",
  },
  {
    id: 4,
    employee: "Youssef Adel",
    amount: 1200,
    usedAmount: 400,
    claimed: false,
    date: "2026-11-10",
  },
];

const formatMoney = (amount) =>
  new Intl.NumberFormat("en-EG", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: 0,
  }).format(amount);

const FINE_TYPE_LABELS = {
  Blackcard: "Black card",
  Bluecard: "Blue card",
};

const getFineTypeLabel = (type) => {
  if (!type) return "—";

  return FINE_TYPE_LABELS[type] || type;
};

const mapFine = (fine) => ({
  id: fine.id,
  employee: fine.userFullName || "—",
  type: getFineTypeLabel(fine.type),
  amount: Number(fine.amount || 0),
  status: fine.status === "Paid" ? "Paid" : "Unpaid",
  date: formatDate(fine.issuedAt, "—"),
});

const getFineStatusColor = (status) =>
  status === "Paid" ? "success" : "warning";
const panelStyle = {
  border: "1px solid #E2E8F0",
  borderRadius: 3,
  boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)",
};

const summaryCards = [
  {
    title: "Total Fines",
    key: "totalFines",
    icon: <TrendingDown />,
    color: "#DC2626",
    bgColor: "#FEE2E2",
  },
  {
    title: "Unpaid Fines",
    key: "pendingFines",
    icon: <AccountBalanceWallet />,
    color: "#D97706",
    bgColor: "#FEF3C7",
  },
  {
    title: "Total Rewards",
    key: "totalRewards",
    icon: <CardGiftcard />,
    color: "#2563EB",
    bgColor: "#DBEAFE",
  },
  {
    title: "Available Rewards",
    key: "remainingRewards",
    icon: <TrendingUp />,
    color: "#16A34A",
    bgColor: "#DCFCE7",
  },
];

export default function FinanceFinesRewards() {
  const [fines, setFines] = useState([]);
  const [rewards, setRewards] = useState([]);

  const [rewardsLoading, setRewardsLoading] = useState(true);
  const [rewardsError, setRewardsError] = useState("");

  const [finesLoading, setFinesLoading] = useState(true);
  const [finesError, setFinesError] = useState("");

  const [search, setSearch] = useState("");
  const [fineStatus, setFineStatus] = useState("All");
  const [activeTab, setActiveTab] = useState("fines");

  const [dialogOpen, setDialogOpen] = useState(false);

  const [form, setForm] = useState({
    employee: "",
    amount: "",
    type: "Late Arrival",
  });

  const loadFines = async () => {
    setFinesLoading(true);

    try {
      const response = await financeService.getFines();
      const list = Array.isArray(response) ? response : [];

      setFines(list.map(mapFine));
      setFinesError("");
    } catch (error) {
      console.error("Failed to load fines:", error);

      setFines([]);
      setFinesError(error.message || "Failed to load fines.");
    } finally {
      setFinesLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadFines();
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  // Same shape a backend call will have. Swap the mock for the rewards
  // endpoint when it exists.
  const loadRewards = async () => {
    setRewardsLoading(true);

    try {
      const response = await Promise.resolve(initialRewards);

      setRewards(Array.isArray(response) ? response : []);
      setRewardsError("");
    } catch (loadError) {
      console.error("Failed to load rewards:", loadError);

      setRewards([]);
      setRewardsError(loadError.message || "Failed to load rewards.");
    } finally {
      setRewardsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadRewards();
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  // Summary calculations
  const totalFines = fines.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  const pendingFines = fines
    .filter((item) => item.status === "Unpaid")
    .reduce((sum, item) => sum + item.amount, 0);

  const totalRewards = rewards.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  const remainingRewards = rewards.reduce(
    (sum, item) => sum + (item.amount - item.usedAmount),
    0
  );

  const summaryValues = {
    totalFines: formatMoney(totalFines),
    pendingFines: formatMoney(pendingFines),
    totalRewards: formatMoney(totalRewards),
    remainingRewards: formatMoney(remainingRewards),
  };

  // Fine filtering
  const filteredFines = useMemo(
    () =>
      fines.filter((item) => {
        const matchesSearch = item.employee
          .toLowerCase()
          .includes(search.toLowerCase());

        const matchesStatus =
          fineStatus === "All" || item.status === fineStatus;

        return matchesSearch && matchesStatus;
      }),
    [fines, search, fineStatus]
  );

  // Reward filtering
  const filteredRewards = useMemo(
    () =>
      rewards.filter((item) =>
        item.employee.toLowerCase().includes(search.toLowerCase())
      ),
    [rewards, search]
  );

  const handleOpenDialog = () => {
    setForm({
      employee: "",
      amount: "",
      type: "Late Arrival",
    });
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
  };

  // Add Reward (fines are created by the backend, not from this page)
  const handleAdd = () => {
    const amount = Number(form.amount);

    if (!form.employee.trim() || !Number.isFinite(amount) || amount <= 0) {
      return;
    }

    const newItem = {
      id: Date.now(),
      employee: form.employee.trim(),
      amount,
      date: new Date().toISOString().slice(0, 10),
    };

    setRewards((previous) => [
      ...previous,
      {
        ...newItem,
        usedAmount: 0,
        claimed: false,
      },
    ]);

    setForm({
      employee: "",
      amount: "",
      type: "Late Arrival",
    });

    setDialogOpen(false);
  };

  // Toggle Reward claim status
  const toggleRewardStatus = (id) => {
    setRewards((previous) =>
      previous.map((item) =>
        item.id === id
          ? { ...item, claimed: !item.claimed }
          : item
      )
    );
  };

  const handleResetFilters = () => {
    setSearch("");
    setFineStatus("All");
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearch("");
    setFineStatus("All");
  };

  return (
    <Box sx={{ width: "100%", minWidth: 0 }}>
      {/* Page Header */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", sm: "center" }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography
            variant="h4"
            fontWeight={800}
            color="#17365D"
            sx={{ mb: 0.7 }}
          >
            Fines & Rewards
          </Typography>

          <Typography color="text.secondary">
            Manage employee fines and reward balances.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={handleOpenDialog}
          sx={{
            bgcolor: "#17365D",
            borderRadius: 2,
            textTransform: "none",
            px: 2.5,
            py: 1,
            "&:hover": {
              bgcolor: "#102A49",
            },
          }}
        >
          Add {activeTab === "fines" ? "Fine" : "Reward"}
        </Button>
      </Stack>

      <Alert
        severity="info"
        sx={{
          mb: 3,
          borderRadius: 2,
          alignItems: "center",
        }}
      >
        {activeTab === "fines"
          ? "Fines are loaded from the backend. Paying a fine is disabled until the backend returns the employee id with each fine record."
          : "Rewards still use demo data: the backend has no rewards endpoint yet."}
      </Alert>

      {/* Summary Cards */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, minmax(0, 1fr))",
            lg: "repeat(4, minmax(0, 1fr))",
          },
          gap: 2,
          mb: 3,
          width: "100%",
        }}
      >
        {summaryCards.map((card) => (
          <Card
            key={card.key}
            sx={{
              ...panelStyle,
              minWidth: 0,
              height: 145,
              display: "flex",
              alignItems: "center",
              transition: "all 0.2s ease",
              "&:hover": {
                transform: "translateY(-3px)",
                boxShadow: "0 8px 20px rgba(15, 23, 42, 0.08)",
              },
            }}
          >
            <CardContent
              sx={{
                width: "100%",
                p: 2.5,
                "&:last-child": {
                  pb: 2.5,
                },
              }}
            >
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                spacing={1}
                sx={{ mb: 2 }}
              >
                <Typography
                  color="text.secondary"
                  fontWeight={600}
                  fontSize={13}
                >
                  {card.title}
                </Typography>

                <Box
                  sx={{
                    width: 42,
                    height: 42,
                    borderRadius: 2,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    bgcolor: card.bgColor,
                    color: card.color,
                    flexShrink: 0,
                  }}
                >
                  {card.icon}
                </Box>
              </Stack>

              <Typography
                variant="h5"
                fontWeight={800}
                color="#17365D"
                sx={{
                  fontSize: { xs: 20, sm: 22 },
                  overflowWrap: "anywhere",
                }}
              >
                {summaryValues[card.key]}
              </Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      {/* Main Content */}
      <Paper sx={{ ...panelStyle, overflow: "hidden" }}>
        {/* Tabs */}
        <Box
          sx={{
            p: 2,
            display: "flex",
            gap: 1,
            borderBottom: "1px solid #E2E8F0",
            flexWrap: "wrap",
          }}
        >
          <Button
            variant={activeTab === "fines" ? "contained" : "text"}
            onClick={() => handleTabChange("fines")}
            sx={{
              textTransform: "none",
              borderRadius: 2,
              bgcolor: activeTab === "fines" ? "#17365D" : "transparent",
              color: activeTab === "fines" ? "#fff" : "text.secondary",
              "&:hover": {
                bgcolor: activeTab === "fines" ? "#102A49" : "#F1F5F9",
              },
            }}
          >
            Fines
            <Chip
              size="small"
              label={fines.length}
              sx={{
                ml: 1,
                height: 21,
                bgcolor:
                  activeTab === "fines"
                    ? "rgba(255,255,255,0.2)"
                    : "#F1F5F9",
                color: activeTab === "fines" ? "#fff" : "text.secondary",
              }}
            />
          </Button>

          <Button
            variant={activeTab === "rewards" ? "contained" : "text"}
            onClick={() => handleTabChange("rewards")}
            sx={{
              textTransform: "none",
              borderRadius: 2,
              bgcolor: activeTab === "rewards" ? "#17365D" : "transparent",
              color: activeTab === "rewards" ? "#fff" : "text.secondary",
              "&:hover": {
                bgcolor: activeTab === "rewards" ? "#102A49" : "#F1F5F9",
              },
            }}
          >
            Rewards
            <Chip
              size="small"
              label={rewards.length}
              sx={{
                ml: 1,
                height: 21,
                bgcolor:
                  activeTab === "rewards"
                    ? "rgba(255,255,255,0.2)"
                    : "#F1F5F9",
                color: activeTab === "rewards" ? "#fff" : "text.secondary",
              }}
            />
          </Button>
        </Box>

        {/* Search and Filters */}
        <Box sx={{ p: 2.5 }}>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "stretch", sm: "center" }}
            spacing={2}
            sx={{ mb: 2 }}
          >
            <Box>
              <Typography fontWeight={700} color="#17365D">
                {activeTab === "fines" ? "Fine Records" : "Reward Records"}
              </Typography>

              <Typography variant="body2" color="text.secondary">
                {activeTab === "fines"
                  ? `${filteredFines.length} fine record(s) found`
                  : `${filteredRewards.length} reward record(s) found`}
              </Typography>
            </Box>

            <Button
              size="small"
              startIcon={<RestartAlt />}
              onClick={handleResetFilters}
              sx={{ textTransform: "none", alignSelf: { xs: "flex-start", sm: "center" } }}
            >
              Reset Filters
            </Button>
          </Stack>

          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            sx={{ mb: 2.5 }}
          >
            <TextField
              size="small"
              fullWidth
              placeholder="Search employee..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              InputProps={{
                startAdornment: (
                  <Search sx={{ color: "text.secondary", mr: 1 }} />
                ),
              }}
            />

            {activeTab === "fines" && (
              <FormControl
                size="small"
                sx={{ minWidth: { xs: "100%", sm: 190 } }}
              >
                <InputLabel>Status</InputLabel>

                <Select
                  value={fineStatus}
                  label="Status"
                  onChange={(event) => setFineStatus(event.target.value)}
                >
                  <MenuItem value="All">All Statuses</MenuItem>
                  <MenuItem value="Unpaid">Unpaid</MenuItem>
                  <MenuItem value="Paid">Paid</MenuItem>
                </Select>
              </FormControl>
            )}
          </Stack>

          {/* Fines Table */}
          {activeTab === "fines" ? (
            <TableContainer>
              <Table sx={{ minWidth: 750 }}>
                <TableHead>
                  <TableRow sx={{ bgcolor: "#F5F7FB" }}>
                    {[
                      "Employee",
                      "Fine Type",
                      "Amount",
                      "Date",
                      "Status",
                      "Action",
                    ].map((heading) => (
                      <TableCell
                        key={heading}
                        align={heading === "Action" ? "right" : "left"}
                        sx={{
                          fontWeight: 700,
                          color: "#17365D",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {heading}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>

                <TableBody>
                  {finesLoading && (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                        <Stack alignItems="center" spacing={1.5}>
                          <CircularProgress size={26} />

                          <Typography color="text.secondary" variant="body2">
                            Loading fines...
                          </Typography>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  )}

                  {!finesLoading && finesError && (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                        <Alert
                          severity="error"
                          sx={{ mb: 2, textAlign: "left", borderRadius: 2 }}
                        >
                          {finesError}
                        </Alert>

                        <Button
                          size="small"
                          startIcon={<RestartAlt />}
                          onClick={loadFines}
                          sx={{ textTransform: "none" }}
                        >
                          Retry
                        </Button>
                      </TableCell>
                    </TableRow>
                  )}

                  {!finesLoading &&
                    !finesError &&
                    filteredFines.map((item) => (
                      <TableRow key={item.id} hover>
                        <TableCell>
                          <Typography fontWeight={600} color="#17365D">
                            {item.employee}
                          </Typography>
                        </TableCell>

                        <TableCell>{item.type}</TableCell>

                        <TableCell
                          sx={{ fontWeight: 600, whiteSpace: "nowrap" }}
                        >
                          {formatMoney(item.amount)}
                        </TableCell>

                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          {item.date}
                        </TableCell>

                        <TableCell>
                          <Chip
                            size="small"
                            label={item.status}
                            color={getFineStatusColor(item.status)}
                            variant="outlined"
                          />
                        </TableCell>

                        <TableCell align="right">
                          <Tooltip title="Not connected yet: the backend does not return the employee id with each fine.">
                            <span>
                              <Button
                                size="small"
                                color="success"
                                disabled
                                sx={{
                                  textTransform: "none",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                Pay
                              </Button>
                            </span>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    ))}

                  {!finesLoading && !finesError && filteredFines.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                        <Typography color="text.secondary">
                          {fines.length === 0
                            ? "No fines recorded for this company yet."
                            : "No fines match your search or status filter."}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            /* Rewards Table */
            <TableContainer>
              <Table sx={{ minWidth: 850 }}>
                <TableHead>
                  <TableRow sx={{ bgcolor: "#F5F7FB" }}>
                    {[
                      "Employee",
                      "Total Reward",
                      "Used Amount",
                      "Remaining",
                      "Date",
                      "Status",
                      "Action",
                    ].map((heading) => (
                      <TableCell
                        key={heading}
                        align={heading === "Action" ? "right" : "left"}
                        sx={{
                          fontWeight: 700,
                          color: "#17365D",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {heading}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>

                <TableBody>
                  {rewardsLoading && (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                        <Stack alignItems="center" spacing={1.5}>
                          <CircularProgress size={26} />

                          <Typography color="text.secondary" variant="body2">
                            Loading rewards...
                          </Typography>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  )}

                  {!rewardsLoading && rewardsError && (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                        <Alert
                          severity="error"
                          sx={{ mb: 2, textAlign: "left", borderRadius: 2 }}
                        >
                          {rewardsError}
                        </Alert>

                        <Button
                          size="small"
                          startIcon={<RestartAlt />}
                          onClick={loadRewards}
                          sx={{ textTransform: "none" }}
                        >
                          Retry
                        </Button>
                      </TableCell>
                    </TableRow>
                  )}

                  {!rewardsLoading &&
                    !rewardsError &&
                    filteredRewards.map((item) => (
                    <TableRow key={item.id} hover>
                      <TableCell>
                        <Typography fontWeight={600} color="#17365D">
                          {item.employee}
                        </Typography>
                      </TableCell>

                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        {formatMoney(item.amount)}
                      </TableCell>

                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        {formatMoney(item.usedAmount)}
                      </TableCell>

                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        <Typography fontWeight={700} color="success.main">
                          {formatMoney(item.amount - item.usedAmount)}
                        </Typography>
                      </TableCell>

                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        {item.date}
                      </TableCell>

                      <TableCell>
                        <Chip
                          size="small"
                          label={item.claimed ? "Claimed" : "Available"}
                          color={item.claimed ? "success" : "info"}
                          variant="outlined"
                        />
                      </TableCell>

                      <TableCell align="right">
                        <Button
                          size="small"
                          color={item.claimed ? "warning" : "success"}
                          onClick={() => toggleRewardStatus(item.id)}
                          sx={{ textTransform: "none" }}
                        >
                          {item.claimed ? "Unclaim" : "Claim"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}

                  {!rewardsLoading &&
                    !rewardsError &&
                    filteredRewards.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                        <Typography color="text.secondary">
                          {rewards.length === 0
                            ? "No reward records yet. They will appear here once the rewards endpoint is connected."
                            : "No rewards match your search."}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>
      </Paper>

      {/* Add Fine / Reward Dialog */}
      <Dialog
        open={dialogOpen}
        onClose={handleCloseDialog}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ color: "#17365D", fontWeight: 700 }}>
          Add {activeTab === "fines" ? "Fine" : "Reward"}
        </DialogTitle>

        <DialogContent dividers>
          {activeTab === "fines" && (
            <Alert severity="info" sx={{ mb: 2, borderRadius: 2 }}>
              Not connected yet: the backend has no endpoint for creating a
              fine from this page.
            </Alert>
          )}

          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              label="Employee Name"
              fullWidth
              disabled={activeTab === "fines"}
              value={form.employee}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  employee: event.target.value,
                }))
              }
            />

            <TextField
              label="Amount (EGP)"
              type="number"
              fullWidth
              disabled={activeTab === "fines"}
              value={form.amount}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  amount: event.target.value,
                }))
              }
              inputProps={{ min: 1 }}
            />

            {activeTab === "fines" && (
              <FormControl fullWidth>
                <InputLabel>Fine Type</InputLabel>

                <Select
                  value={form.type}
                  label="Fine Type"
                  disabled={activeTab === "fines"}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      type: event.target.value,
                    }))
                  }
                >
                  <MenuItem value="Late Arrival">Late Arrival</MenuItem>
                  <MenuItem value="Absence">Absence</MenuItem>
                  <MenuItem value="Policy Violation">
                    Policy Violation
                  </MenuItem>
                  <MenuItem value="Other">Other</MenuItem>
                </Select>
              </FormControl>
            )}
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={handleCloseDialog}
            sx={{ textTransform: "none" }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleAdd}
            disabled={
              activeTab === "fines" ||
              !form.employee.trim() ||
              !form.amount ||
              !Number.isFinite(Number(form.amount)) ||
              Number(form.amount) <= 0
            }
            sx={{
              bgcolor: "#17365D",
              textTransform: "none",
              "&:hover": {
                bgcolor: "#102A49",
              },
            }}
          >
            Add {activeTab === "fines" ? "Fine" : "Reward"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}