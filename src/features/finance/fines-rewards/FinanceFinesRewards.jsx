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
  IconButton,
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
  AccountBalanceWallet,
  CardGiftcard,
  Search,
  TrendingDown,
  TrendingUp,
  RestartAlt,
  VisibilityOutlined,
} from "@mui/icons-material";

import DetailsDialog from "../../../components/common/DetailsDialog";
import cardService from "../../../services/cardService";
import financeService from "../../../services/financeService";
import {
  getCardColor,
  getCardStatusLabel,
} from "../../../utils/cardStyles";
import { formatCurrency, formatDate } from "../../../utils/formatters";

const initialRewards = [];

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
    live: true,
    icon: <TrendingDown />,
    color: "#DC2626",
    bgColor: "#FEE2E2",
  },
  {
    title: "Unpaid Fines",
    key: "pendingFines",
    live: true,
    icon: <AccountBalanceWallet />,
    color: "#D97706",
    bgColor: "#FEF3C7",
  },
  {
    title: "Total Rewards",
    key: "totalRewards",
    live: false,
    icon: <CardGiftcard />,
    color: "#2563EB",
    bgColor: "#DBEAFE",
  },
  {
    title: "Available Rewards",
    key: "remainingRewards",
    live: false,
    icon: <TrendingUp />,
    color: "#16A34A",
    bgColor: "#DCFCE7",
  },
];

export default function FinanceFinesRewards() {
  const [fines, setFines] = useState([]);
  const [fineDetails, setFineDetails] = useState(null);
  const [fineDetailsLoading, setFineDetailsLoading] = useState(false);
  const [fineDetailsError, setFineDetailsError] = useState("");

  const openFineDetails = async (fine) => {
    setFineDetails(fine);
    setFineDetailsLoading(true);
    setFineDetailsError("");

    try {
      const full = await financeService.getFineById(fine.id);

      setFineDetails({ ...fine, ...(full || {}) });
    } catch (detailsLoadError) {
      setFineDetailsError(
        detailsLoadError.message || "Failed to load the fine details."
      );
    } finally {
      setFineDetailsLoading(false);
    }
  };
  const [rewards, setRewards] = useState([]);

  const [rewardsLoading, setRewardsLoading] = useState(true);
  const [rewardsError, setRewardsError] = useState("");

  const [finesLoading, setFinesLoading] = useState(true);
  const [finesError, setFinesError] = useState("");

  const [search, setSearch] = useState("");
  const [fineStatus, setFineStatus] = useState("All");
  const [activeTab, setActiveTab] = useState("fines");

  const [message, setMessage] = useState("");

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
    totalFines: formatCurrency(totalFines),
    pendingFines: formatCurrency(pendingFines),
    totalRewards: formatCurrency(totalRewards),
    remainingRewards: formatCurrency(remainingRewards),
  };

  const isLoadingCard = (card) =>
    card.live ? finesLoading : rewardsLoading;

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

  // Toggle Reward claim status
  const toggleRewardStatus = (id) => {
    setRewards((previous) =>
      previous.map((item) =>
        item.id === id
          ? { ...item, claimed: !item.claimed }
          : item
      )
    );

    setMessage(
      "Preview only: the reward status changed on this screen and was not saved."
    );
  };

  const [myCards, setMyCards] = useState([]);
  const [cardsLoading, setCardsLoading] = useState(true);
  const [cardsError, setCardsError] = useState("");
  const [settleOpen, setSettleOpen] = useState(false);
  const [settling, setSettling] = useState(false);
  const [cardsMessage, setCardsMessage] = useState("");

  const [paidUserId, setPaidUserId] = useState("");
  const [payingFine, setPayingFine] = useState(false);
  const [payFineMessage, setPayFineMessage] = useState("");

  useEffect(() => {
    const timer = setTimeout(async () => {
      setCardsLoading(true);

      try {
        setMyCards(await cardService.getMyCards());
        setCardsError("");
      } catch (cardsLoadError) {
        setMyCards([]);
        setCardsError(
          cardsLoadError.message || "Failed to load your attendance cards."
        );
      } finally {
        setCardsLoading(false);
      }
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  const handleSettleCards = async () => {
    setSettling(true);

    try {
      const response = await cardService.settleMyCards();
      setSettleOpen(false);
      setCardsMessage(
        typeof response === "string" && response
          ? response
          : "Your attendance cards were settled."
      );
      setMyCards(await cardService.getMyCards());
    } catch (settleError) {
      setSettleOpen(false);
      setCardsMessage(
        settleError.message || "Failed to settle your cards."
      );
    } finally {
      setSettling(false);
    }
  };

  // Live: PUT /api/Finance/PaidFine/{userid}. The fines list does not return
  // the user id, so the Finance user types it in.
  const handlePayFine = async () => {
    const userId = paidUserId.trim();

    if (!userId) {
      setPayFineMessage("Enter the employee user id.");
      return;
    }

    setPayingFine(true);

    try {
      const response = await financeService.payFine(userId);

      setPayFineMessage(
        typeof response === "string" && response
          ? response
          : "The unpaid fines for that user were marked as paid."
      );
      setPaidUserId("");

      await loadFines();
    } catch (payError) {
      setPayFineMessage(
        payError.message || "Failed to mark the fines as paid."
      );
    } finally {
      setPayingFine(false);
    }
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
          variant="outlined"
          startIcon={<RestartAlt />}
          onClick={() => {
            loadFines();
            loadRewards();
          }}
          disabled={finesLoading || rewardsLoading}
          sx={{
            borderRadius: 2,
            textTransform: "none",
            px: 2.5,
            py: 1,
            color: "#17365D",
            borderColor: "#CBD5E1",
            "&:hover": {
              borderColor: "#17365D",
              bgcolor: "rgba(23, 54, 93, 0.04)",
            },
          }}
        >
          Refresh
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
          ? "The fines table and its two summary cards are live data from the backend. The fines list does not return the employee id, so a fine is paid through the user id form above."
          : "Rewards are not available yet: the backend has no rewards endpoint, so the rewards table and its two summary cards are empty. Once it exists they will show each employee, the reward amount, the used amount and the remaining balance."}
      </Alert>

      {message && (
        <Alert
          severity="info"
          onClose={() => setMessage("")}
          sx={{ mb: 3, borderRadius: 2 }}
        >
          {message}
        </Alert>
      )}

      {/* My own attendance cards - GET /api/Card/GetAllCards and PUT /api/Card/settle */}
      <Card elevation={0} sx={{ ...panelStyle, p: 2.25, mb: 3 }}>
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          spacing={2}
          mb={2}
        >
          <Stack direction="row" alignItems="center" spacing={1}>
            <CardGiftcard fontSize="small" color="primary" />

            <Typography fontSize={16} fontWeight={700}>
              My attendance cards
            </Typography>

            <Chip
              label="Live"
              size="small"
              color="success"
              variant="outlined"
              sx={{ height: 20, fontSize: 10 }}
            />
          </Stack>

          <Button
            variant="outlined"
            size="small"
            disabled={cardsLoading || myCards.length === 0}
            onClick={() => setSettleOpen(true)}
            sx={{ borderRadius: 2, textTransform: "none" }}
          >
            Settle my cards
          </Button>
        </Stack>

        {cardsMessage && (
          <Alert
            severity="info"
            onClose={() => setCardsMessage("")}
            sx={{ mb: 2, borderRadius: 2 }}
          >
            {cardsMessage}
          </Alert>
        )}

        {cardsLoading ? (
          <Box py={3} display="flex" justifyContent="center">
            <CircularProgress size={24} />
          </Box>
        ) : cardsError ? (
          <Alert severity="error" sx={{ borderRadius: 2 }}>
            {cardsError}
          </Alert>
        ) : myCards.length === 0 ? (
          <Typography fontSize={12} color="text.secondary">
            You have no attendance cards on record.
          </Typography>
        ) : (
          <Stack spacing={1}>
            {myCards.map((card, index) => {
              const color = getCardColor(card.color);

              return (
                <Stack
                  key={`${card.issuedAt}-${index}`}
                  direction={{ xs: "column", sm: "row" }}
                  alignItems={{ xs: "flex-start", sm: "center" }}
                  justifyContent="space-between"
                  spacing={1}
                  sx={{
                    p: 1.5,
                    border: "1px solid",
                    borderColor: "divider",
                    borderRadius: 2,
                  }}
                >
                  <Chip
                    label={`${color.label} card`}
                    size="small"
                    sx={{
                      height: 23,
                      fontSize: 10,
                      fontWeight: 600,
                      borderRadius: 1.5,
                      color: color.color,
                      bgcolor: color.bg,
                    }}
                  />

                  <Typography fontSize={12} color="text.secondary">
                    {card.source || "Attendance"}
                  </Typography>

                  <Typography fontSize={12}>
                    {formatDate(card.issuedAt, "—")}
                  </Typography>

                  <Typography fontSize={12} fontWeight={600}>
                    {getCardStatusLabel(card.status)}
                  </Typography>
                </Stack>
              );
            })}
          </Stack>
        )}
      </Card>

      {/* Mark one user's unpaid fines as paid - PUT /api/Finance/PaidFine/{userid} */}
      <Card elevation={0} sx={{ ...panelStyle, p: 2.25, mb: 3 }}>
        <Stack
          direction="row"
          alignItems="center"
          spacing={1}
          mb={2}
        >
          <AccountBalanceWallet fontSize="small" color="primary" />

          <Typography fontSize={16} fontWeight={700}>
            Mark a user&apos;s fines as paid
          </Typography>

          <Chip
            label="Live"
            size="small"
            color="success"
            variant="outlined"
            sx={{ height: 20, fontSize: 10 }}
          />
        </Stack>

        <Typography fontSize={12} color="text.secondary" mb={2}>
          The fines table does not return the employee user id, so enter it
          here. This marks every unpaid fine on that user&apos;s record as paid.
        </Typography>

        {payFineMessage && (
          <Alert
            severity="info"
            onClose={() => setPayFineMessage("")}
            sx={{ mb: 2, borderRadius: 2 }}
          >
            {payFineMessage}
          </Alert>
        )}

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          alignItems={{ xs: "stretch", sm: "center" }}
        >
          <TextField
            size="small"
            label="Employee user id"
            value={paidUserId}
            onChange={(event) => setPaidUserId(event.target.value)}
            sx={{ minWidth: 260 }}
          />

          <Button
            variant="contained"
            disabled={payingFine}
            onClick={handlePayFine}
            sx={{ borderRadius: 2, textTransform: "none" }}
          >
            {payingFine ? "Marking as paid..." : "Mark as paid"}
          </Button>
        </Stack>
      </Card>

      <Dialog open={settleOpen} onClose={() => setSettleOpen(false)}>
        <DialogTitle>Settle your cards?</DialogTitle>

        <DialogContent>
          <Typography fontSize={13} color="text.secondary">
            This marks every active attendance card on your record as settled.
            It does not pay or cancel a fine.
          </Typography>
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setSettleOpen(false)}>Cancel</Button>

          <Button
            variant="contained"
            onClick={handleSettleCards}
            disabled={settling}
            sx={{ textTransform: "none" }}
          >
            {settling ? "Settling..." : "Settle"}
          </Button>
        </DialogActions>
      </Dialog>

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
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    color="text.secondary"
                    fontWeight={600}
                    fontSize={13}
                  >
                    {card.title}
                  </Typography>

                  <Chip
                    label={card.live ? "Live" : "No endpoint"}
                    size="small"
                    sx={{
                      mt: 0.5,
                      height: 20,
                      fontSize: 11,
                      fontWeight: 700,
                      bgcolor: card.live ? "#DCFCE7" : "#F1F5F9",
                      color: card.live ? "#15803D" : "#64748B",
                    }}
                  />
                </Box>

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
                {isLoadingCard(card) ? "..." : summaryValues[card.key]}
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
                          {formatCurrency(item.amount)}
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

                        <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                          <Tooltip title="View details">
                            <IconButton
                              size="small"
                              onClick={() => openFineDetails(item)}
                              sx={{ color: "#2563EB" }}
                            >
                              <VisibilityOutlined fontSize="small" />
                            </IconButton>
                          </Tooltip>

                          <Tooltip title="The fines list does not return the employee id. Use 'Mark a user's fines as paid' above with that employee's user id.">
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
                        {formatCurrency(item.amount)}
                      </TableCell>

                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        {formatCurrency(item.usedAmount)}
                      </TableCell>

                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        <Typography fontWeight={700} color="success.main">
                          {formatCurrency(item.amount - item.usedAmount)}
                        </Typography>
                      </TableCell>

                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        {formatDate(item.date, "—")}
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

      <DetailsDialog
        open={Boolean(fineDetails)}
        onClose={() => setFineDetails(null)}
        title="Fine details"
        loading={fineDetailsLoading}
        error={fineDetailsError}
        fields={fineDetails ? [
          { label: "Employee", value: fineDetails.employee || fineDetails.userFullName },
          { label: "Type", value: fineDetails.type },
          { label: "Amount", value: formatCurrency(fineDetails.amount) },
          { label: "Status", value: fineDetails.status },
          { label: "Method", value: fineDetails.method },
          { label: "Issued", value: fineDetails.date || formatDate(fineDetails.issuedAt, "—") },
          { label: "Due", value: formatDate(fineDetails.dueDate, "—") },
          {
            label: "Blocks check-in",
            value: fineDetails.blocksCheckIn ? "Yes" : "No",
          },
        ] : []}
      />
    </Box>
  );
}