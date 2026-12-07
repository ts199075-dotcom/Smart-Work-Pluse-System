import { useEffect, useMemo, useRef, useState } from "react";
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
  Search,
  Schedule,
  TrendingDown,
  TrendingUp,
  RestartAlt,
  VisibilityOutlined,
} from "@mui/icons-material";

import DetailsDialog from "../../../components/common/DetailsDialog";
import PageHeader from "../../../components/common/PageHeader";
import adminService from "../../../services/adminService";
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
  dueDate: formatDate(fine.dueDate, "—"),
  method: fine.method || "—",
  blocksCheckIn: Boolean(fine.blocksCheckIn),
  issuedAt: fine.issuedAt,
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

  // Paying a fine: PUT /api/Finance/PaidFine/{userid} needs the employee's
  // account id. The fines list only returns names, so the id comes from the
  // Admin member list and the Finance user picks the employee by name.
  const [members, setMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [membersLoaded, setMembersLoaded] = useState(false);
  const [membersError, setMembersError] = useState(null);
  const [payDialogOpen, setPayDialogOpen] = useState(false);
  const [paySearchText, setPaySearchText] = useState("");
  const [selectedMember, setSelectedMember] = useState(null);
  const [payNameAmbiguous, setPayNameAmbiguous] = useState(false);
  const [payingFine, setPayingFine] = useState(false);
  const [payFineMessage, setPayFineMessage] = useState("");
  const [payFineError, setPayFineError] = useState("");
  const pendingNameRef = useRef("");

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

  const resolveMemberByName = (list, name) => {
    const target = normalizeName(name);

    if (!target) return { member: null, ambiguous: false };

    const matches = list.filter(
      (member) => normalizeName(member.fullName) === target
    );

    return {
      member: matches.length === 1 ? matches[0] : null,
      ambiguous: matches.length > 1,
    };
  };

  // GET /api/Admin/ShowAllMembers is the only endpoint that returns members
  // with their ids, and it is Admin only: a Finance login gets 403.
  const loadMembers = async () => {
    setMembersLoading(true);

    try {
      const list = await adminService.getMembers();
      const nextMembers = Array.isArray(list) ? list : [];

      setMembers(nextMembers);
      setMembersError(null);

      const pendingName = pendingNameRef.current;

      if (pendingName) {
        const { member, ambiguous } = resolveMemberByName(
          nextMembers,
          pendingName
        );

        setSelectedMember(member);
        setPayNameAmbiguous(ambiguous);
      }
    } catch (loadError) {
      setMembers([]);
      setMembersError({
        forbidden: loadError?.status === 403,
        message: loadError?.message || "Failed to load the employee list.",
      });
    } finally {
      setMembersLoading(false);
      setMembersLoaded(true);
    }
  };

  const openPayDialog = (employeeName = "") => {
    const name = employeeName || "";

    pendingNameRef.current = name;
    setPayDialogOpen(true);
    setPayFineMessage("");
    setPayFineError("");
    setPaySearchText(name);

    if (membersLoaded) {
      const { member, ambiguous } = resolveMemberByName(members, name);

      setSelectedMember(member);
      setPayNameAmbiguous(ambiguous);
    } else {
      setSelectedMember(null);
      setPayNameAmbiguous(false);
    }

    if (!membersLoaded && !membersLoading) {
      loadMembers();
    }
  };

  const closePayDialog = () => {
    setPayDialogOpen(false);
    setPayingFine(false);
    setPayFineError("");
    pendingNameRef.current = "";
  };

  // Live: PUT /api/Finance/PaidFine/{userid}. The backend takes the employee's
  // first unpaid fine, so one call pays one fine.
  const handlePayFine = async () => {
    if (!selectedMember) {
      setPayFineError("Pick the employee whose fine is being paid.");
      return;
    }

    setPayingFine(true);
    setPayFineMessage("");
    setPayFineError("");

    try {
      const response = await financeService.payFine(selectedMember.id);
      const answer =
        typeof response === "string" ? response : response?.message;

      setPayFineMessage(
        answer || `A fine was marked as paid for ${selectedMember.fullName}.`
      );

      await loadFines();
    } catch (payError) {
      setPayFineError(payError.message || "Failed to mark the fine as paid.");
    } finally {
      setPayingFine(false);
    }
  };

  const unpaidFines = useMemo(
    () => fines.filter((item) => item.status === "Unpaid"),
    [fines]
  );

  const unpaidTotal = useMemo(
    () => unpaidFines.reduce((sum, item) => sum + item.amount, 0),
    [unpaidFines]
  );

  const memberOptions = useMemo(
    () =>
      [...members].sort((left, right) =>
        String(left.fullName || "").localeCompare(String(right.fullName || ""))
      ),
    [members]
  );

  // The fines list carries names only, so the selected employee's fines are
  // matched by name against what is loaded on this page.
  const selectedMemberFines = useMemo(() => {
    if (!selectedMember) return [];

    const target = normalizeName(selectedMember.fullName);

    return fines.filter((item) => normalizeName(item.employee) === target);
  }, [fines, selectedMember]);

  const selectedMemberUnpaid = selectedMemberFines.filter(
    (item) => item.status === "Unpaid"
  );

  const selectedMemberUnpaidTotal = selectedMemberUnpaid.reduce(
    (sum, item) => sum + item.amount,
    0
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
              onClick={() => openPayDialog()}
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
          ? "The fines table and the two fine summary cards are live data. The fines list does not return the employee's account id, so paying a fine starts by picking the employee by name."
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

      {payFineMessage && !payDialogOpen && (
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
                                : "Pick this employee and mark one of their unpaid fines as paid."
                            }
                          >
                            <span>
                              <Button
                                size="small"
                                variant="outlined"
                                color="success"
                                disabled={item.status === "Paid"}
                                onClick={() => openPayDialog(item.employee)}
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

      {/* Pay a fine: pick the employee by name, send their id to
          PUT /api/Finance/PaidFine/{userid}. */}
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
          <Typography fontSize={13} color="text.secondary" sx={{ mb: 2.5 }}>
            PUT /api/Finance/PaidFine/{"{userid}"} needs the employee&apos;s
            account id, and the fines list returns names only, so the employee
            is picked by name here.
          </Typography>

          {membersLoading && (
            <Stack alignItems="center" spacing={1.5} sx={{ py: 3 }}>
              <CircularProgress size={24} />

              <Typography fontSize={12} color="text.secondary">
                Loading employees...
              </Typography>
            </Stack>
          )}

          {!membersLoading && membersError && (
            <Alert
              severity={membersError.forbidden ? "warning" : "error"}
              sx={{ borderRadius: 2, alignItems: "flex-start" }}
            >
              <Typography fontSize={13} fontWeight={700} sx={{ mb: 0.5 }}>
                {membersError.forbidden
                  ? "The employee list is not available to this role"
                  : "Could not load the employee list"}
              </Typography>

              <Typography fontSize={12.5}>
                {membersError.forbidden
                  ? "GET /api/Admin/ShowAllMembers is restricted to the Admin role, so the server answers 403 Forbidden for a Finance account. Paying a fine needs the employee's account id, so the backend has to expose a member list to Finance: allow Finance on ShowAllMembers, or add a Finance-visible list such as GET /api/Finance/GetEmployees that returns each employee's id and name."
                  : membersError.message}
              </Typography>

              <Button
                size="small"
                startIcon={<RestartAlt />}
                onClick={loadMembers}
                sx={{ mt: 1, textTransform: "none" }}
              >
                Retry
              </Button>
            </Alert>
          )}

          {!membersLoading && !membersError && (
            <>
              <Autocomplete
                size="small"
                options={memberOptions}
                value={selectedMember}
                inputValue={paySearchText}
                onInputChange={(event, value) => setPaySearchText(value)}
                onChange={(event, value) => {
                  setSelectedMember(value || null);
                  setPayNameAmbiguous(false);
                }}
                getOptionLabel={(option) => option.fullName || ""}
                isOptionEqualToValue={(option, value) => option.id === value.id}
                filterOptions={(options, state) => {
                  const term = normalizeName(state.inputValue);

                  if (!term) return options;

                  return options.filter(
                    (option) =>
                      normalizeName(option.fullName).includes(term) ||
                      normalizeName(option.email).includes(term)
                  );
                }}
                noOptionsText="No employee matches that name."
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

                        <Typography fontSize={11.5} color="text.secondary" noWrap>
                          {option.email || "No email"} · {option.role || "No role"}
                        </Typography>
                      </Box>

                      {option.isActive === false && (
                        <Chip
                          label="Inactive"
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: 10.5,
                            fontWeight: 700,
                            bgcolor: "#FEE2E2",
                            color: "#B91C1C",
                          }}
                        />
                      )}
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

              {payNameAmbiguous && (
                <Alert severity="info" sx={{ mt: 1.5, borderRadius: 2 }}>
                  More than one employee has this name. Pick the right one from
                  the list.
                </Alert>
              )}

              {selectedMember ? (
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
                      {initialsOf(selectedMember.fullName)}
                    </Avatar>

                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        fontSize={14}
                        fontWeight={700}
                        color="#17365D"
                        noWrap
                      >
                        {selectedMember.fullName}
                      </Typography>

                      <Typography fontSize={11.5} color="text.secondary" noWrap>
                        {selectedMember.email || "No email"} · Account id{" "}
                        {String(selectedMember.id || "").slice(0, 8)}...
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
                          selectedMemberUnpaid.length > 0
                            ? "#B45309"
                            : "#15803D"
                        }
                      >
                        {selectedMemberUnpaid.length}
                      </Typography>
                    </Box>

                    <Box>
                      <Typography fontSize={11} color="text.secondary">
                        Outstanding amount
                      </Typography>

                      <Typography fontSize={16} fontWeight={800} color="#17365D">
                        {formatCurrency(selectedMemberUnpaidTotal)}
                      </Typography>
                    </Box>
                  </Stack>

                  <Typography fontSize={11} color="text.secondary" sx={{ mt: 1.25 }}>
                    Matched by name against the fines loaded on this page. One
                    call marks one unpaid fine as paid: the backend takes that
                    employee&apos;s first unpaid fine, so pay again to clear the
                    rest.
                  </Typography>
                </Box>
              ) : (
                <Typography fontSize={12} color="text.secondary" sx={{ mt: 2 }}>
                  Start typing a name, then pick the employee whose fine is
                  being paid.
                </Typography>
              )}
            </>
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
            onClick={handlePayFine}
            disabled={
              !selectedMember ||
              payingFine ||
              membersLoading ||
              Boolean(membersError)
            }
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