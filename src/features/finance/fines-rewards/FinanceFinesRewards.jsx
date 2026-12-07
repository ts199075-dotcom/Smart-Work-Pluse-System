import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Autocomplete,
  Avatar,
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
  InputAdornment,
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
  CheckCircleOutlined,
  EmojiEventsOutlined,
  Search,
  Schedule,
  TrendingDown,
  TrendingUp,
  RestartAlt,
  VisibilityOutlined,
} from "@mui/icons-material";

import DetailsDialog from "../../../components/common/DetailsDialog";
import PageHeader from "../../../components/common/PageHeader";
import cardService from "../../../services/cardService";
import financeService from "../../../services/financeService";
import rewardService from "../../../services/rewardService";
import {
  getCardColor,
  getCardStatusLabel,
} from "../../../utils/cardStyles";
import { formatCurrency, formatDate } from "../../../utils/formatters";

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
  // The employee's account id is what PUT /api/Finance/PaidFine/{id} pays
  // with, so the row carries it. FineAllResponse returns it as userId; older
  // responses used applicationUserId, so both are read. A response with
  // neither leaves this empty and the row falls back to the employee picker.
  employeeId:
    fine.userId ||
    fine.applicationUserId ||
    fine.ApplicationUserId ||
    "",
  employee: fine.userFullName || "—",
  type: getFineTypeLabel(fine.type),
  amount: Number(fine.amount || 0),
  status: fine.status === "Paid" ? "Paid" : "Unpaid",
  date: formatDate(fine.issuedAt, "—"),
  dueDate: formatDate(fine.dueDate, "—"),
  method: fine.method || "—",
  blocksCheckIn: Boolean(fine.blocksCheckIn),
  issuedAt: fine.issuedAt,
});

// RewardResponse from the backend: id, employeeId, employeeName, amount,
// createdAt, isIncludedInPayroll, payrollId.
const mapReward = (reward) => ({
  id: reward.id,
  employeeId: reward.employeeId || "",
  employee: reward.employeeName || "—",
  amount: Number(reward.amount || 0),
  createdAt: reward.createdAt || null,
  includedInPayroll: Boolean(reward.isIncludedInPayroll),
  payrollId: reward.payrollId ?? null,
});

const normalizeName = (value) => String(value ?? "").trim().toLowerCase();

const initialsOf = (value) =>
  String(value || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

// Paid and unpaid are the only two states the backend has, so each one gets
// its own colour and icon instead of a shared outlined pill.
const FINE_STATUS_META = {
  Paid: {
    label: "Paid",
    color: "#15803D",
    bgcolor: "#DCFCE7",
    icon: CheckCircleOutlined,
  },
  Unpaid: {
    label: "Unpaid",
    color: "#B45309",
    bgcolor: "#FEF3C7",
    icon: Schedule,
  },
};

function FineStatusChip({ status }) {
  const meta = FINE_STATUS_META[status] || FINE_STATUS_META.Unpaid;
  const StatusIcon = meta.icon;

  return (
    <Chip
      size="small"
      icon={<StatusIcon sx={{ fontSize: 15 }} />}
      label={meta.label}
      sx={{
        height: 24,
        fontSize: 12,
        fontWeight: 700,
        borderRadius: 1.5,
        color: meta.color,
        bgcolor: meta.bgcolor,
        "& .MuiChip-icon": { color: meta.color },
      }}
    />
  );
}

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
    live: true,
    icon: <CardGiftcard />,
    color: "#2563EB",
    bgColor: "#DBEAFE",
  },
  {
    title: "Not yet in payroll",
    key: "pendingRewards",
    live: true,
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

  const [rewardsMessage, setRewardsMessage] = useState("");
  const [evaluatingAll, setEvaluatingAll] = useState(false);
  const [evaluateBusyId, setEvaluateBusyId] = useState(null);

  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const [leaderboardError, setLeaderboardError] = useState("");

  const [rewardDetails, setRewardDetails] = useState(null);
  const [rewardDetailsLoading, setRewardDetailsLoading] = useState(false);
  const [rewardDetailsError, setRewardDetailsError] = useState("");

  // GET /api/Reward/all - Admin and Finance only, the rewards already granted.
  const loadRewards = async () => {
    setRewardsLoading(true);

    try {
      const response = await rewardService.getAll();
      const list = Array.isArray(response) ? response : [];

      setRewards(list.map(mapReward));
      setRewardsError("");
    } catch (loadError) {
      console.error("Failed to load rewards:", loadError);

      setRewards([]);
      setRewardsError(loadError.message || "Failed to load rewards.");
    } finally {
      setRewardsLoading(false);
    }
  };

  // GET /api/Reward/leaderboard - who holds the most green cards.
  const loadLeaderboard = async () => {
    setLeaderboardLoading(true);

    try {
      const response = await rewardService.getLeaderboard(5);
      const list = Array.isArray(response) ? response : [];

      setLeaderboard(list);
      setLeaderboardError("");
    } catch (loadError) {
      console.error("Failed to load the rewards leaderboard:", loadError);

      setLeaderboard([]);
      setLeaderboardError(
        loadError.message || "Failed to load the rewards leaderboard."
      );
    } finally {
      setLeaderboardLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadRewards();
      loadLeaderboard();
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  // POST /api/Reward/evaluate-all - turns settled green cards into rewards.
  const handleEvaluateAll = async () => {
    setEvaluatingAll(true);
    setRewardsMessage("");

    try {
      const result = await rewardService.evaluateAll();

      setRewardsMessage(
        result
          ? `${result.employeesEvaluated ?? 0} employee(s) evaluated, ${
              result.employeesRewarded ?? 0
            } rewarded with ${
              result.totalRewardsCreated ?? 0
            } reward(s) worth ${formatCurrency(result.totalRewardAmount)}.`
          : "Rewards evaluated."
      );

      await Promise.all([loadRewards(), loadLeaderboard()]);
    } catch (evaluateError) {
      console.error("Reward evaluation failed:", evaluateError);

      setRewardsMessage(
        evaluateError.message || "Reward evaluation failed."
      );
    } finally {
      setEvaluatingAll(false);
    }
  };

  // POST /api/Reward/evaluate/{employeeId} - one employee at a time.
  const handleEvaluateOne = async (reward) => {
    if (!reward.employeeId) return;

    setEvaluateBusyId(reward.id);
    setRewardsMessage("");

    try {
      const result = await rewardService.evaluateEmployee(reward.employeeId);

      setRewardsMessage(
        result
          ? `${result.employeeName || reward.employee}: ${
              result.rewardsCreated ?? 0
            } new reward(s), ${formatCurrency(result.totalRewardAmount)}, ${
              result.remainingGreenCards ?? 0
            } green card(s) left over.`
          : `${reward.employee} evaluated.`
      );

      await Promise.all([loadRewards(), loadLeaderboard()]);
    } catch (evaluateError) {
      console.error("Reward evaluation failed:", evaluateError);

      setRewardsMessage(evaluateError.message || "Reward evaluation failed.");
    } finally {
      setEvaluateBusyId(null);
    }
  };

  // GET /api/Reward/{id} - one reward record in full.
  const openRewardDetails = async (reward) => {
    setRewardDetails(reward);
    setRewardDetailsLoading(true);
    setRewardDetailsError("");

    try {
      const full = await rewardService.getById(reward.id);

      setRewardDetails({ ...reward, ...(full ? mapReward(full) : {}) });
    } catch (detailsLoadError) {
      setRewardDetailsError(
        detailsLoadError.message || "Failed to load this reward."
      );
    } finally {
      setRewardDetailsLoading(false);
    }
  };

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

  // A reward stops being "pending" once a payroll picked it up.
  const pendingRewards = rewards
    .filter((item) => !item.includedInPayroll)
    .reduce((sum, item) => sum + item.amount, 0);

  const summaryValues = {
    totalFines: formatCurrency(totalFines),
    pendingFines: formatCurrency(pendingFines),
    totalRewards: formatCurrency(totalRewards),
    pendingRewards: formatCurrency(pendingRewards),
  };

  const isLoadingCard = (card) =>
    card.key === "totalFines" || card.key === "pendingFines"
      ? finesLoading
      : rewardsLoading;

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

  const [myCards, setMyCards] = useState([]);
  const [cardsLoading, setCardsLoading] = useState(true);
  const [cardsError, setCardsError] = useState("");
  const [settleOpen, setSettleOpen] = useState(false);
  const [settling, setSettling] = useState(false);
  const [cardsMessage, setCardsMessage] = useState("");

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

  // Paying a fine: PUT /api/Finance/PaidFine/{userid} takes the employee's
  // account id. GET /api/Finance/ShowAllFines returns it as applicationUserId,
  // so a row pays its own fine. When the response carries no ids yet, Pay falls
  // back to picking the employee from the ids the fines list does have.
  const [payDialogOpen, setPayDialogOpen] = useState(false);
  const [paySearchText, setPaySearchText] = useState("");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [confirmFine, setConfirmFine] = useState(null);
  const [payingFine, setPayingFine] = useState(false);
  const [payFineMessage, setPayFineMessage] = useState("");
  const [payFineError, setPayFineError] = useState("");

  // Distinct employees on the loaded fines, keyed by the account id the backend
  // pays with. A fine whose response has no id cannot be paid from here yet, so
  // it is left out of the picker.
  const fineEmployees = useMemo(() => {
    const byId = new Map();

    fines.forEach((item) => {
      const id = String(item.employeeId || "").trim();

      if (!id) return;

      const entry = byId.get(id) || {
        id,
        fullName: item.employee,
        unpaidCount: 0,
        unpaidTotal: 0,
      };

      if (item.status === "Unpaid") {
        entry.unpaidCount += 1;
        entry.unpaidTotal += item.amount;
      }

      byId.set(id, entry);
    });

    return [...byId.values()].sort((left, right) =>
      String(left.fullName || "").localeCompare(String(right.fullName || ""))
    );
  }, [fines]);

  const finesHaveEmployeeIds = fineEmployees.length > 0;

  const selectedEmployee =
    fineEmployees.find((item) => item.id === selectedEmployeeId) || null;

  const openPayPicker = (employeeName = "") => {
    const name = String(employeeName || "");
    const match = name
      ? fineEmployees.find(
          (item) => normalizeName(item.fullName) === normalizeName(name)
        )
      : null;

    setPaySearchText(name);
    setSelectedEmployeeId(match ? match.id : "");
    setPayFineMessage("");
    setPayFineError("");
    setPayDialogOpen(true);
  };

  const closePayDialog = () => {
    setPayDialogOpen(false);
    setPayingFine(false);
    setPayFineError("");
  };

  const closeConfirmPay = () => {
    setConfirmFine(null);
    setPayingFine(false);
    setPayFineError("");
  };

  // A row pays itself when the fines response carries its employee id.
  // Otherwise Pay opens the picker instead of ever sending an empty id.
  const handleRowPayClick = (fine) => {
    setPayFineMessage("");
    setPayFineError("");

    if (String(fine.employeeId || "").trim()) {
      setConfirmFine(fine);
      return;
    }

    openPayPicker(fine.employee);
  };

  // Live: PUT /api/Finance/PaidFine/{userid}. The backend takes that employee's
  // first unpaid fine, so one call pays one fine.
  const payFineForEmployee = async (employeeId, employeeName) => {
    const id = String(employeeId || "").trim();

    if (!id) {
      setPayFineError(
        "This fine has no employee account id in the fines response, so it cannot be paid from this screen yet."
      );

      return false;
    }

    setPayingFine(true);
    setPayFineMessage("");
    setPayFineError("");

    try {
      const response = await financeService.payFine(id);
      const answer =
        typeof response === "string" ? response : response?.message;

      setPayFineMessage(
        answer ||
          `A fine was marked as paid for ${employeeName || "this employee"}.`
      );

      await loadFines();

      return true;
    } catch (payError) {
      setPayFineError(payError.message || "Failed to mark the fine as paid.");

      return false;
    } finally {
      setPayingFine(false);
    }
  };

  const handleConfirmPay = async () => {
    if (!confirmFine) return;

    const paid = await payFineForEmployee(
      confirmFine.employeeId,
      confirmFine.employee
    );

    if (paid) {
      setConfirmFine(null);
    }
  };

  const handlePaySelectedEmployee = async () => {
    if (!selectedEmployee) {
      setPayFineError("Pick the employee whose fine is being paid.");

      return;
    }

    await payFineForEmployee(selectedEmployee.id, selectedEmployee.fullName);
  };

  const unpaidFines = useMemo(
    () => fines.filter((item) => item.status === "Unpaid"),
    [fines]
  );

  const unpaidTotal = useMemo(
    () => unpaidFines.reduce((sum, item) => sum + item.amount, 0),
    [unpaidFines]
  );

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
      <PageHeader
        title="Fines & Rewards"
        subtitle="Manage employee fines and reward balances."
        action={
          <Stack direction="row" spacing={1.5}>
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

            <Button
              variant="contained"
              startIcon={<AccountBalanceWallet />}
              onClick={() => openPayPicker()}
              sx={{
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 700,
                px: 2.5,
                py: 1,
                bgcolor: "#17365D",
                boxShadow: "none",
                "&:hover": { bgcolor: "#102A49", boxShadow: "none" },
              }}
            >
              Pay a fine
            </Button>
          </Stack>
        }
      />

      <Alert
        severity="info"
        sx={{
          mb: 3,
          borderRadius: 2,
          alignItems: "center",
        }}
      >
        {activeTab === "fines"
          ? finesHaveEmployeeIds
            ? "The fines table and the two fine summary cards are live data. Pay works from the row: it sends that row's employee id to PUT /api/Finance/PaidFine/{id}, and the backend marks that employee's first unpaid fine as paid, so one call pays one fine."
            : "The fines table and the two fine summary cards are live data. This response carries no employee account id, so a row cannot pay itself yet: FineAllResponse needs to return userId with each fine. Until then, Pay opens the employee picker built from the ids the list does carry."

          : "Rewards are live: the table and its two cards come from GET /api/Reward/all. Rewards are created from settled green cards by POST /api/Reward/evaluate-all (or one employee at a time), and each one moves into a payroll when Finance generates that month."}
      </Alert>

      {activeTab === "rewards" && rewardsMessage && (
        <Alert
          severity={rewardsMessage.toLowerCase().includes("fail") ? "error" : "success"}
          onClose={() => setRewardsMessage("")}
          sx={{ mb: 3, borderRadius: 2 }}
        >
          {rewardsMessage}
        </Alert>
      )}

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

      {payFineMessage && !payDialogOpen && !confirmFine && (
        <Alert
          severity="success"
          onClose={() => setPayFineMessage("")}
          sx={{ mb: 3, borderRadius: 2 }}
        >
          {payFineMessage}
        </Alert>
      )}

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

              {activeTab === "fines" && !finesLoading && !finesError && (
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ mt: 1, flexWrap: "wrap", rowGap: 1 }}
                >
                  <Chip
                    size="small"
                    label={`${unpaidFines.length} unpaid`}
                    sx={{
                      height: 24,
                      fontSize: 12,
                      fontWeight: 700,
                      borderRadius: 1.5,
                      color: "#B45309",
                      bgcolor: "#FEF3C7",
                    }}
                  />

                  <Chip
                    size="small"
                    label={`${formatCurrency(unpaidTotal)} outstanding`}
                    sx={{
                      height: 24,
                      fontSize: 12,
                      fontWeight: 600,
                      borderRadius: 1.5,
                      color: "#475569",
                      bgcolor: "#F1F5F9",
                    }}
                  />
                </Stack>
              )}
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
              <Table sx={{ minWidth: 560 }}>
                <TableHead>
                  <TableRow sx={{ bgcolor: "#F5F7FB" }}>
                    {[
                      "Employee",
                      "Fine Type",
                      "Amount",
                      "Issued",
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
                          display:
                            heading === "Issued"
                              ? { xs: "none", lg: "table-cell" }
                              : undefined,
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

                          {item.status === "Unpaid" && item.blocksCheckIn && (
                            <Typography
                              fontSize={11}
                              fontWeight={600}
                              sx={{ color: "#B45309", mt: 0.25 }}
                            >
                              Blocks check-in
                            </Typography>
                          )}
                        </TableCell>

                        <TableCell>{item.type}</TableCell>

                        <TableCell
                          sx={{
                            whiteSpace: "nowrap",
                            fontWeight: 700,
                            color:
                              item.status === "Unpaid" ? "#B45309" : "#475569",
                          }}
                        >
                          {formatCurrency(item.amount)}
                        </TableCell>

                        <TableCell
                          sx={{
                            whiteSpace: "nowrap",
                            display: { xs: "none", lg: "table-cell" },
                          }}
                        >
                          <Typography fontSize={13} color="#17365D">
                            {item.date}
                          </Typography>

                          <Typography fontSize={11} color="text.secondary">
                            Due {item.dueDate}
                          </Typography>
                        </TableCell>

                        <TableCell>
                          <FineStatusChip status={item.status} />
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

                          <Tooltip
                            title={
                              item.status === "Paid"
                                ? "This fine is already paid."
                                : item.employeeId
                                  ? `Pay this ${formatCurrency(item.amount)} fine for ${item.employee}.`
                                  : "This fine has no employee account id in the response yet, so Pay opens the employee picker."
                            }
                          >
                            <span>
                              <Button
                                size="small"
                                variant="outlined"
                                color="success"
                                disabled={item.status === "Paid"}
                                onClick={() => handleRowPayClick(item)}
                                sx={{
                                  ml: 1,
                                  textTransform: "none",
                                  whiteSpace: "nowrap",
                                  fontWeight: 600,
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
            <>
              {/* Top green-card holders - GET /api/Reward/leaderboard */}
              <Box
                sx={{
                  mx: 2.5,
                  mt: 2.5,
                  p: 2,
                  borderRadius: 2,
                  border: "1px solid #E2E8F0",
                  bgcolor: "#F8FAFC",
                }}
              >
                <Stack
                  direction="row"
                 
                  spacing={2}
                  sx={{alignItems: "center", justifyContent: "space-between", mb: 1.5, flexWrap: "wrap", rowGap: 1}}
                >
                  <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                    <EmojiEventsOutlined fontSize="small" sx={{ color: "#B45309" }} />
                    <Typography fontWeight={700} color="#17365D">
                      Green card leaderboard
                    </Typography>
                  </Stack>

                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<RestartAlt fontSize="small" />}
                    onClick={loadLeaderboard}
                    disabled={leaderboardLoading}
                    sx={{ textTransform: "none" }}
                  >
                    Refresh
                  </Button>
                </Stack>

                {leaderboardLoading && (
                  <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                    <CircularProgress size={16} />
                    <Typography variant="body2" color="text.secondary">
                      Loading the leaderboard...
                    </Typography>
                  </Stack>
                )}

                {!leaderboardLoading && leaderboardError && (
                  <Typography variant="body2" color="error.main">
                    {leaderboardError}
                  </Typography>
                )}

                {!leaderboardLoading && !leaderboardError && leaderboard.length === 0 && (
                  <Typography variant="body2" color="text.secondary">
                    Nobody holds an active green card yet.
                  </Typography>
                )}

                {!leaderboardLoading && !leaderboardError && leaderboard.length > 0 && (
                  <Stack spacing={1}>
                    {leaderboard.map((entry) => (
                      <Stack
                        key={`${entry.rank}-${entry.employeeId}`}
                        direction="row"
                       
                        spacing={2}
                        sx={{alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", rowGap: 0.5}}
                      >
                        <Stack direction="row" spacing={1.2} sx={{ alignItems: "center" }}>
                          <Chip
                            size="small"
                            label={`#${entry.rank}`}
                            sx={{
                              height: 22,
                              fontWeight: 700,
                              borderRadius: 1.5,
                              color: entry.rank === 1 ? "#B45309" : "#334155",
                              bgcolor: entry.rank === 1 ? "#FEF3C7" : "#E2E8F0",
                            }}
                          />
                          <Typography fontSize={13} fontWeight={600} color="#17365D">
                            {entry.employeeName}
                          </Typography>
                        </Stack>

                        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                          <Typography fontSize={12} color="text.secondary">
                            {entry.netActiveGreenCards ?? 0} green card(s)
                          </Typography>
                          <Typography fontSize={13} fontWeight={700} color="success.main">
                            {formatCurrency(entry.totalRewardsEarned)}
                          </Typography>
                        </Stack>
                      </Stack>
                    ))}
                  </Stack>
                )}
              </Box>

              <Box sx={{ p: 2.5, pb: 0 }}>
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                 
                  alignItems={{ xs: "stretch", sm: "center" }}
                  spacing={1.5} sx={{ justifyContent: "space-between" }}>
                  <Box>
                    <Typography fontWeight={700} color="#17365D">
                      Reward records
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      One row per reward already granted, with whether a payroll
                      has picked it up yet.
                    </Typography>
                  </Box>

                  <Button
                    variant="contained"
                    startIcon={<CardGiftcard fontSize="small" />}
                    onClick={handleEvaluateAll}
                    disabled={evaluatingAll}
                    sx={{
                      textTransform: "none",
                      fontWeight: 700,
                      borderRadius: 2,
                      bgcolor: "#17365D",
                      "&:hover": { bgcolor: "#102A49" },
                    }}
                  >
                    {evaluatingAll ? "Evaluating..." : "Evaluate green cards"}
                  </Button>
                </Stack>
              </Box>

              <TableContainer>
              <Table sx={{ minWidth: 850 }}>
                <TableHead>
                  <TableRow sx={{ bgcolor: "#F5F7FB" }}>
                    {[
                      "Employee",
                      "Reward amount",
                      "Created",
                      "Payroll",
                      "Actions",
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
                      <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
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
                      <TableCell colSpan={5} align="center" sx={{ py: 5 }}>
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
                        <Typography fontWeight={700} color="success.main">
                          {formatCurrency(item.amount)}
                        </Typography>
                      </TableCell>

                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        {formatDate(item.createdAt, "—")}
                      </TableCell>

                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        <Chip
                          size="small"
                          variant="outlined"
                          color={item.includedInPayroll ? "success" : "warning"}
                          label={
                            item.includedInPayroll
                              ? `In payroll${item.payrollId ? ` #${item.payrollId}` : ""}`
                              : "Waiting for payroll"
                          }
                        />
                      </TableCell>

                      <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                        <Tooltip title="Re-evaluate this employee's cards">
                          <span>
                            <Button
                              size="small"
                              color="success"
                              disabled={
                                !item.employeeId || evaluateBusyId === item.id
                              }
                              onClick={() => handleEvaluateOne(item)}
                              sx={{ textTransform: "none" }}
                            >
                              Evaluate
                            </Button>
                          </span>
                        </Tooltip>

                        <Tooltip title="View this reward">
                          <IconButton
                            size="small"
                            onClick={() => openRewardDetails(item)}
                            sx={{ color: "#2563EB", ml: 0.5 }}
                          >
                            <VisibilityOutlined fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}

                  {!rewardsLoading &&
                    !rewardsError &&
                    filteredRewards.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 5 }}>
                        <Typography color="text.secondary">
                          {rewards.length === 0
                            ? "No rewards granted yet. Evaluate the green cards to create them."
                            : "No rewards match your search."}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            </>
          )}
        </Box>
      </Paper>

      {/* One reward record in full - GET /api/Reward/{id} */}
      <Dialog
        open={Boolean(rewardDetails)}
        onClose={() => setRewardDetails(null)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle sx={{ fontWeight: 800, color: "#17365D", pb: 1 }}>
          {rewardDetails?.employee} · reward
        </DialogTitle>

        <DialogContent dividers>
          {rewardDetailsLoading && (
            <Stack alignItems="center" spacing={1.5} sx={{ py: 2 }}>
              <CircularProgress size={22} />
              <Typography variant="body2" color="text.secondary">
                Loading the reward...
              </Typography>
            </Stack>
          )}

          {rewardDetailsError && (
            <Alert severity="error">{rewardDetailsError}</Alert>
          )}

          {rewardDetails && !rewardDetailsLoading && (
            <Stack spacing={1.2}>
              {[
                ["Amount", formatCurrency(rewardDetails.amount)],
                ["Created", formatDate(rewardDetails.createdAt, "—")],
                [
                  "In payroll",
                  rewardDetails.includedInPayroll
                    ? `Yes${rewardDetails.payrollId ? ` (payroll #${rewardDetails.payrollId})` : ""}`
                    : "Not yet",
                ],
                ["Employee id", rewardDetails.employeeId || "—"],
              ].map(([label, value]) => (
                <Box
                  key={label}
                  sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}
                >
                  <Typography fontSize={13} color="text.secondary">
                    {label}
                  </Typography>
                  <Typography fontSize={13} fontWeight={600} textAlign="right">
                    {value}
                  </Typography>
                </Box>
              ))}
            </Stack>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setRewardDetails(null)} sx={{ textTransform: "none" }}>
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Pay one fine straight from its row: PUT /api/Finance/PaidFine/{id}
          with the employee id that fine carries. */}
      <Dialog
        open={Boolean(confirmFine)}
        onClose={() => {
          if (!payingFine) closeConfirmPay();
        }}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle sx={{ fontWeight: 800, color: "#17365D", pb: 1 }}>
          Pay this fine?
        </DialogTitle>

        <DialogContent dividers>
          <Typography fontSize={13} color="text.secondary" sx={{ mb: 2 }}>
            PUT /api/Finance/PaidFine/{"{id}"} marks this employee&apos;s first
            unpaid fine as paid. One call pays one fine, so pay again to clear
            the rest.
          </Typography>

          <Box
            sx={{
              p: 2,
              borderRadius: 2,
              border: "1px solid #E2E8F0",
              bgcolor: "#F8FAFC",
            }}
          >
            <Stack direction="row" justifyContent="space-between" spacing={2}>
              <Typography fontSize={14} fontWeight={700} color="#17365D">
                {confirmFine?.employee || "—"}
              </Typography>

              <Typography fontSize={14} fontWeight={800} color="#B45309">
                {formatCurrency(confirmFine?.amount || 0)}
              </Typography>
            </Stack>

            <Typography
              fontSize={11.5}
              color="text.secondary"
              sx={{ mt: 0.75 }}
            >
              {confirmFine?.type} · Due {confirmFine?.dueDate} · Employee id{" "}
              {String(confirmFine?.employeeId || "").slice(0, 8)}...
            </Typography>

            {confirmFine?.blocksCheckIn && (
              <Typography
                fontSize={11.5}
                fontWeight={600}
                sx={{ color: "#B45309", mt: 0.5 }}
              >
                This fine blocks check-in until it is paid.
              </Typography>
            )}
          </Box>

          {payFineError && (
            <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
              {payFineError}
            </Alert>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            onClick={closeConfirmPay}
            disabled={payingFine}
            sx={{ textTransform: "none" }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleConfirmPay}
            disabled={payingFine}
            sx={{
              borderRadius: 2,
              textTransform: "none",
              fontWeight: 700,
              bgcolor: "#17365D",
              boxShadow: "none",
              "&:hover": { bgcolor: "#102A49", boxShadow: "none" },
            }}
          >
            {payingFine ? "Marking as paid..." : "Mark as paid"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Fallback: the fines response has no employee id, so the employee is
          picked from the ids the list does carry. */}
      <Dialog
        open={payDialogOpen}
        onClose={closePayDialog}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ fontWeight: 800, color: "#17365D", pb: 1 }}>
          Pay a fine
        </DialogTitle>

        <DialogContent dividers>
          {finesHaveEmployeeIds ? (
            <>
              <Typography fontSize={13} color="text.secondary" sx={{ mb: 2.5 }}>
                Pick the employee. PUT /api/Finance/PaidFine/{"{id}"} marks that
                employee&apos;s first unpaid fine as paid, so one call pays one
                fine.
              </Typography>

              <Autocomplete
                size="small"
                options={fineEmployees}
                value={selectedEmployee}
                inputValue={paySearchText}
                onInputChange={(event, value) => setPaySearchText(value)}
                onChange={(event, value) => {
                  setSelectedEmployeeId(value ? value.id : "");
                }}
                getOptionLabel={(option) => option.fullName || ""}
                isOptionEqualToValue={(option, value) => option.id === value.id}
                filterOptions={(options, state) => {
                  const term = normalizeName(state.inputValue);

                  if (!term) return options;

                  return options.filter((option) =>
                    normalizeName(option.fullName).includes(term)
                  );
                }}
                noOptionsText="No employee with a fine matches that name."
                renderOption={(props, option) => {
                  const { key, ...optionProps } = props;

                  return (
                    <Box
                      component="li"
                      key={key}
                      {...optionProps}
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.25,
                        py: 1,
                      }}
                    >
                      <Avatar
                        sx={{
                          width: 30,
                          height: 30,
                          bgcolor: "#E8EEF7",
                          color: "#17365D",
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      >
                        {initialsOf(option.fullName)}
                      </Avatar>

                      <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                        <Typography
                          fontSize={13.5}
                          fontWeight={600}
                          color="#17365D"
                          noWrap
                        >
                          {option.fullName || "—"}
                        </Typography>

                        <Typography
                          fontSize={11.5}
                          color="text.secondary"
                          noWrap
                        >
                          {option.unpaidCount} unpaid ·{" "}
                          {formatCurrency(option.unpaidTotal)}
                        </Typography>
                      </Box>
                    </Box>
                  );
                }}
                renderInput={(params) => {
                  const { slotProps, ...inputParams } = params;

                  return (
                    <TextField
                      {...inputParams}
                      label="Employee"
                      placeholder="Type a name"
                      slotProps={{
                        ...slotProps,
                        input: {
                          ...slotProps.input,
                          startAdornment: (
                            <>
                              <InputAdornment position="start">
                                <Search fontSize="small" />
                              </InputAdornment>
                              {slotProps.input.startAdornment}
                            </>
                          ),
                        },
                      }}
                    />
                  );
                }}
              />

              {selectedEmployee && (
                <Box
                  sx={{
                    mt: 2,
                    p: 2,
                    border: "1px solid #E2E8F0",
                    borderRadius: 2,
                    bgcolor: "#F8FAFC",
                  }}
                >
                  <Stack direction="row" spacing={1.25} alignItems="center">
                    <Avatar
                      sx={{
                        width: 34,
                        height: 34,
                        bgcolor: "#17365D",
                        color: "#fff",
                        fontSize: 13,
                        fontWeight: 700,
                      }}
                    >
                      {initialsOf(selectedEmployee.fullName)}
                    </Avatar>

                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        fontSize={14}
                        fontWeight={700}
                        color="#17365D"
                        noWrap
                      >
                        {selectedEmployee.fullName}
                      </Typography>

                      <Typography
                        fontSize={11.5}
                        color="text.secondary"
                        noWrap
                      >
                        Account id{" "}
                        {String(selectedEmployee.id || "").slice(0, 8)}...
                      </Typography>
                    </Box>
                  </Stack>

                  <Stack
                    direction="row"
                    spacing={3}
                    sx={{ mt: 1.75, pt: 1.5, borderTop: "1px solid #E2E8F0" }}
                  >
                    <Box>
                      <Typography fontSize={11} color="text.secondary">
                        Unpaid fines on record
                      </Typography>

                      <Typography
                        fontSize={16}
                        fontWeight={800}
                        color={
                          selectedEmployee.unpaidCount > 0
                            ? "#B45309"
                            : "#15803D"
                        }
                      >
                        {selectedEmployee.unpaidCount}
                      </Typography>
                    </Box>

                    <Box>
                      <Typography fontSize={11} color="text.secondary">
                        Outstanding amount
                      </Typography>

                      <Typography
                        fontSize={16}
                        fontWeight={800}
                        color="#17365D"
                      >
                        {formatCurrency(selectedEmployee.unpaidTotal)}
                      </Typography>
                    </Box>
                  </Stack>

                  <Typography
                    fontSize={11}
                    color="text.secondary"
                    sx={{ mt: 1.25 }}
                  >
                    Counted from the fines loaded on this page. One call marks
                    one unpaid fine as paid: the backend takes that
                    employee&apos;s first unpaid fine, so pay again to clear the
                    rest.
                  </Typography>
                </Box>
              )}

              {!selectedEmployee && (
                <Typography fontSize={12} color="text.secondary" sx={{ mt: 2 }}>
                  Start typing a name, then pick the employee whose fine is
                  being paid.
                </Typography>
              )}
            </>
          ) : (
            <Alert
              severity="info"
              sx={{ borderRadius: 2, alignItems: "flex-start" }}
            >
              <Typography fontSize={13} fontWeight={700} sx={{ mb: 0.5 }}>
                This response has no employee account id
              </Typography>

              <Typography fontSize={12.5}>
                Paying a fine sends the employee&apos;s account id to PUT
                /api/Finance/PaidFine/{"{id}"}, and GET
                /api/Finance/ShowAllFines does not return that id today: the id
                on each fine is the fine&apos;s own id. One field closes this on
                the backend: FineAllResponse has to carry userId, filled from
                fine.ApplicationUserId. This screen then pays straight from the
                row with no other change.
              </Typography>
            </Alert>
          )}

          {payFineMessage && (
            <Alert severity="success" sx={{ mt: 2, borderRadius: 2 }}>
              {payFineMessage}
            </Alert>
          )}

          {payFineError && (
            <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
              {payFineError}
            </Alert>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={closePayDialog} sx={{ textTransform: "none" }}>
            Close
          </Button>

          <Button
            variant="contained"
            onClick={handlePaySelectedEmployee}
            disabled={!selectedEmployee || payingFine || !finesHaveEmployeeIds}
            sx={{
              borderRadius: 2,
              textTransform: "none",
              fontWeight: 700,
              bgcolor: "#17365D",
              boxShadow: "none",
              "&:hover": { bgcolor: "#102A49", boxShadow: "none" },
            }}
          >
            {payingFine ? "Marking as paid..." : "Mark as paid"}
          </Button>
        </DialogActions>
      </Dialog>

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