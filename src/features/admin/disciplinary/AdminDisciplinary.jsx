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
  InputAdornment,
  MenuItem,
  Paper,
  Snackbar,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  IconButton,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  BlockOutlined,
  CheckCircleOutlineOutlined,
  CardMembershipOutlined,
  PaidOutlined,
  RestartAlt,
  SearchRounded,
  TrendingDownOutlined,
  VisibilityOutlined,
  WarningAmberOutlined,
} from "@mui/icons-material";

import DetailsDialog from "../../../components/common/DetailsDialog";
import PageHeader from "../../../components/common/PageHeader";
import MyAttendanceCards from "../../../components/common/MyAttendanceCards";
import StatCard from "../../../components/common/StatCard";
import adminService from "../../../services/adminService";
import cardService from "../../../services/cardService";
import { useAuth } from "../../../contexts/AuthContext";
import { CARD_COLORS as CARD_COLOR_PALETTE } from "../../../utils/cardStyles";
import { formatCurrency, formatDate } from "../../../utils/formatters";

const CARD_COLOR_FILTERS = ["All", "Green", "Blue", "Black", "Yellow"];
const CARD_STATUS_FILTERS = ["All", "Active", "Cancelled", "Settled"];
const FINE_TYPES = ["All", "Blackcard", "Bluecard"];
const FINE_STATUSES = ["All", "Unpaid", "Paid"];

const cardColorStyles = Object.values(CARD_COLOR_PALETTE).reduce(
  (styles, entry) => ({
    ...styles,
    [entry.label]: { bgcolor: entry.bg, color: entry.color },
  }),
  {}
);

const cardColorChip = (color) =>
  cardColorStyles[color] || { bgcolor: "#F1F5F9", color: "#64748B" };

const fineTypeLabel = (type) => {
  switch (type) {
    case "Blackcard":
      return "Black card";

    case "Bluecard":
      return "Blue card";

    default:
      return type || "—";
  }
};

const toDateOnly = (value) => {
  if (!value) return "";

  const text = String(value);

  return text.length >= 10 ? text.slice(0, 10) : text;
};

const panelStyle = {
  border: "1px solid #E8EDF5",
  borderRadius: "14px",
};

export default function AdminDisciplinary({
  title = "Disciplinary",
  subtitle = "Review attendance cards and the fines issued from them.",
  notice = "Cards and fines are read only here. Cards are issued automatically from attendance, and a fine is paid from the finance side.",
  fetchCards = adminService.getCards,
  fetchCardById = adminService.getCardById,
  fetchFineById = adminService.getFineById,
  showFines = true,
  showMyCards = true,
  onCancelCard = cardService.cancelCard,
}) {
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const { user } = useAuth();

  // A card belongs to the employee it was issued to, and the backend refuses to
  // cancel your own card. The card payload carries the employee's name rather
  // than an id, so the name is what the own-row check can match.
  const isOwnCard = (card) => {
    const owner = String(card?.userName || "").trim().toLowerCase();
    const currentUser = String(user?.name || "").trim().toLowerCase();

    return Boolean(owner) && Boolean(currentUser) && owner === currentUser;
  };
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const [details, setDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const openDetails = async (kind, item) => {
    setDetails({ kind, data: item });
    setDetailsLoading(true);
    setDetailsError("");

    try {
      const fetchById = kind === "card" ? fetchCardById : fetchFineById;
      const full = await fetchById(item.id);

      setDetails({ kind, data: { ...item, ...(full || {}) } });
    } catch (detailsLoadError) {
      setDetailsError(
        detailsLoadError.message || "Failed to load the details."
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const [cards, setCards] = useState([]);
  const [fines, setFines] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeTab, setActiveTab] = useState("cards");
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("");

  const loadDisciplinary = useCallback(async () => {
    setLoading(true);

    try {
      const [cardsResponse, finesResponse] = await Promise.all([
        fetchCards(),
        showFines ? adminService.getFines() : Promise.resolve([]),
      ]);

      setCards(
        (Array.isArray(cardsResponse) ? cardsResponse : []).map((card) => ({
          ...card,
          date: toDateOnly(card.issuedAt),
        }))
      );

      setFines(
        (Array.isArray(finesResponse) ? finesResponse : []).map((fine) => ({
          ...fine,
          date: toDateOnly(fine.issuedAt),
          dueDate: toDateOnly(fine.dueDate),
          amount: Number(fine.amount || 0),
        }))
      );

      setError("");
    } catch (loadError) {
      console.error("Failed to load cards and fines:", loadError);

      setCards([]);
      setFines([]);
      setError(loadError.message || "Failed to load cards and fines.");
    } finally {
      setLoading(false);
    }
  }, [fetchCards, showFines]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDisciplinary();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadDisciplinary]);

  const stats = useMemo(() => {
    const activeCards = cards.filter((card) => card.status === "Active").length;
    const unpaidFines = fines.filter((fine) => fine.status === "Unpaid");
    const unpaidAmount = unpaidFines.reduce(
      (total, fine) => total + fine.amount,
      0
    );

    return {
      totalCards: cards.length,
      activeCards,
      cancelledCards: cards.filter((card) => card.status === "Cancelled").length,
      settledCards: cards.filter((card) => card.status === "Settled").length,
      unpaidFines: unpaidFines.length,
      unpaidAmount,
    };
  }, [cards, fines]);

  const filteredCards = useMemo(() => {
    const search = searchTerm.toLowerCase().trim();

    return cards.filter((card) => {
      const matchesSearch =
        !search || (card.userName || "").toLowerCase().includes(search);

      const matchesType =
        typeFilter === "All" || card.color === typeFilter;

      const matchesStatus =
        statusFilter === "All" || card.status === statusFilter;

      const matchesDate = !dateFilter || card.date === dateFilter;

      return matchesSearch && matchesType && matchesStatus && matchesDate;
    });
  }, [cards, searchTerm, typeFilter, statusFilter, dateFilter]);

  const filteredFines = useMemo(() => {
    const search = searchTerm.toLowerCase().trim();

    return fines.filter((fine) => {
      const matchesSearch =
        !search || (fine.userFullName || "").toLowerCase().includes(search);

      const matchesType = typeFilter === "All" || fine.type === typeFilter;

      const matchesStatus =
        statusFilter === "All" || fine.status === statusFilter;

      const matchesDate = !dateFilter || fine.date === dateFilter;

      return matchesSearch && matchesType && matchesStatus && matchesDate;
    });
  }, [fines, searchTerm, typeFilter, statusFilter, dateFilter]);

  const handleCancelCard = async () => {
    if (!cancelTarget || !onCancelCard) return;

    setCancelling(true);

    try {
      await onCancelCard(cancelTarget.id);

      setCards((previous) =>
        previous.map((card) =>
          card.id === cancelTarget.id ? { ...card, status: "Cancelled" } : card
        )
      );

      setSnackbar({
        open: true,
        message: `Card for ${cancelTarget.userName || "the employee"} was cancelled.`,
        severity: "success",
      });
    } catch (cancelError) {
      console.error("Failed to cancel the card:", cancelError);

      setSnackbar({
        open: true,
        message:
          cancelError.status === 404
            ? "That card could not be cancelled: it is already cancelled or settled, or it is your own card."
            : cancelError.message || "Failed to cancel the card.",
        severity: "error",
      });
    } finally {
      setCancelling(false);
      setCancelTarget(null);
    }
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setTypeFilter("All");
    setStatusFilter("All");
    setSearchTerm("");
    setDateFilter("");
  };

  const handleResetFilters = () => {
    setTypeFilter("All");
    setStatusFilter("All");
    setSearchTerm("");
    setDateFilter("");
  };

  const isCardsTab = activeTab === "cards";

  const typeOptions = isCardsTab ? CARD_COLOR_FILTERS : FINE_TYPES;
  const statusOptions = isCardsTab ? CARD_STATUS_FILTERS : FINE_STATUSES;

  return (
    <Box sx={{ pb: 4 }}>
      <PageHeader
        title={title}
        subtitle={subtitle}
        action={
          <Button
            variant="outlined"
            startIcon={<RestartAlt />}
            onClick={loadDisciplinary}
            disabled={loading}
            sx={{ borderRadius: "10px", textTransform: "none", fontWeight: 700 }}
          >
            Refresh
          </Button>
        }
      />

      <Alert severity="info" sx={{ mb: 3, borderRadius: "10px", alignItems: "center" }}>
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
          title="Total Cards"
          value={loading ? "..." : stats.totalCards}
          subtitle="Cards issued to employees"
          icon={<CardMembershipOutlined />}
          color="#2563EB"
          bgColor="#EFF6FF"
        />

        <StatCard
          title="Active Cards"
          value={loading ? "..." : stats.activeCards}
          subtitle="Cards still counting"
          icon={<WarningAmberOutlined />}
          color="#D97706"
          bgColor="#FFFBEB"
        />

        {showFines ? (
          <>
            <StatCard
              title="Unpaid Fines"
              value={loading ? "..." : stats.unpaidFines}
              subtitle="Fines waiting for payment"
              icon={<TrendingDownOutlined />}
              color="#DC2626"
              bgColor="#FEF2F2"
            />

            <StatCard
              title="Unpaid Amount"
              value={loading ? "..." : formatCurrency(stats.unpaidAmount)}
              subtitle="Total of the unpaid fines"
              icon={<PaidOutlined />}
              color="#16A34A"
              bgColor="#F0FDF4"
            />
          </>
        ) : (
          <>
            <StatCard
              title="Cancelled Cards"
              value={loading ? "..." : stats.cancelledCards}
              subtitle="Cards cancelled by HR or Admin"
              icon={<BlockOutlined />}
              color="#DC2626"
              bgColor="#FEF2F2"
            />

            <StatCard
              title="Settled Cards"
              value={loading ? "..." : stats.settledCards}
              subtitle="Cards already settled"
              icon={<CheckCircleOutlineOutlined />}
              color="#16A34A"
              bgColor="#F0FDF4"
            />
          </>
        )}
      </Box>

      {showMyCards ? <MyAttendanceCards sx={{ mb: 3 }} /> : null}

      <Paper elevation={0} sx={{ ...panelStyle, p: { xs: 2, md: 2.5 } }}>
        {showFines && (
        <Tabs
          value={activeTab}
          onChange={(_, value) => handleTabChange(value)}
          sx={{ mb: 2, minHeight: 40 }}
        >
          <Tab
            value="cards"
            label={`Cards (${cards.length})`}
            sx={{ textTransform: "none", fontWeight: 700, minHeight: 40 }}
          />

          <Tab
            value="fines"
            label={`Fines (${fines.length})`}
            sx={{ textTransform: "none", fontWeight: 700, minHeight: 40 }}
          />
        </Tabs>
        )}

        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={1.5}
          sx={{ mb: 2, justifyContent: "space-between", alignItems: { xs: "stretch", md: "center" }}}
        >
          <Box>
            <Typography sx={{ fontSize: 16, fontWeight: 800 }} color="#17365D">
              {isCardsTab ? "Attendance Cards" : "Issued Fines"}
            </Typography>

            <Typography color="text.secondary" sx={{ mt: 0.3, fontSize: 13}}>
              {isCardsTab
                ? "Filter by employee, card colour, status or date."
                : "Filter by employee, fine type, status or date."}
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

        <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} sx={{ mb: 2 }}>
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
            label={isCardsTab ? "Colour" : "Type"}
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
            sx={{ minWidth: 160 }}
          >
            {typeOptions.map((option) => (
              <MenuItem key={option} value={option}>
                {option === "All"
                  ? isCardsTab
                    ? "All Colours"
                    : "All Types"
                  : fineTypeLabel(option)}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            size="small"
            label="Status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            sx={{ minWidth: 160 }}
          >
            {statusOptions.map((option) => (
              <MenuItem key={option} value={option}>
                {option === "All" ? "All Statuses" : option}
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

        <Typography color="text.secondary" sx={{ mb: 1.5, fontSize: 13}}>
          {isCardsTab
            ? `Showing ${filteredCards.length} of ${cards.length} cards`
            : `Showing ${filteredFines.length} of ${fines.length} fines`}
        </Typography>

        <TableContainer sx={{ overflowX: "auto" }}>
          <Table sx={{ minWidth: 820 }}>
            <TableHead>
              <TableRow sx={{ bgcolor: "#F8FAFC" }}>
                {(isCardsTab
                  ? [
                      "Employee",
                      "Colour",
                      "Source",
                      "Status",
                      "Issued",
                      "Actions",
                    ]
                  : ["Employee", "Type", "Amount", "Status", "Issued", "Due", "Actions"]
                ).map((heading) => (
                  <TableCell
                    key={heading}
                    sx={{
                      fontWeight: 700,
                      fontSize: 13,
                      color: "#64748B",
                      borderBottom: "none",
                      py: 1.8,
                    }}
                  >
                    {heading}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell
                    colSpan={isCardsTab ? 6 : 7}
                    align="center"
                    sx={{ py: 6 }}
                  >
                    <CircularProgress size={26} sx={{ color: "#17365D" }} />

                    <Typography
                      color="text.secondary"
                      sx={{ mt: 1.5, fontSize: 13}}
                    >
                      Loading {isCardsTab ? "cards" : "fines"}...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell
                    colSpan={isCardsTab ? 6 : 7}
                    align="center"
                    sx={{ py: 5 }}
                  >
                    <Alert
                      severity="error"
                      sx={{ textAlign: "left" }}
                      action={
                        <Button
                          color="inherit"
                          size="small"
                          onClick={loadDisciplinary}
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
              ) : isCardsTab ? (
                filteredCards.length > 0 ? (
                  filteredCards.map((card) => (
                    <TableRow
                      key={card.id}
                      hover
                      sx={{ "&:last-child td": { borderBottom: 0 } }}
                    >
                      <TableCell sx={{ py: 1.8 }}>
                        <Typography sx={{ fontSize: 13, fontWeight: 700 }}
                          color="#17365D"
                        >
                          {card.userName || "Unknown employee"}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Chip
                          label={card.color || "—"}
                          size="small"
                          sx={{
                            fontSize: 12,
                            fontWeight: 700,
                            ...cardColorChip(card.color),
                          }}
                        />
                      </TableCell>

                      <TableCell>
                        <Typography sx={{ fontSize: 13 }} color="text.secondary">
                          {card.source || "—"}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Chip
                          label={card.status || "—"}
                          size="small"
                          color={
                            card.status === "Active"
                              ? "warning"
                              : card.status === "Settled"
                                ? "success"
                                : "default"
                          }
                          sx={{ fontSize: 12, fontWeight: 600 }}
                        />
                      </TableCell>

                      <TableCell>
                        <Typography sx={{ fontSize: 13 }} color="text.secondary">
                          {formatDate(card.date, "—")}
                        </Typography>
                      </TableCell>

                        <TableCell>
                          <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
                            <Tooltip title="View details">
                              <IconButton
                                size="small"
                                onClick={() => openDetails("card", card)}
                                sx={{ color: "#2563EB" }}
                              >
                                <VisibilityOutlined fontSize="small" />
                              </IconButton>
                            </Tooltip>

                            {onCancelCard && (
                              <Tooltip
                                title={
                                  isOwnCard(card)
                                    ? "You cannot cancel your own card"
                                    : ""
                                }
                              >
                                <span>
                                  <Button
                                    size="small"
                                    color="error"
                                    disabled={
                                      card.status !== "Active" || isOwnCard(card)
                                    }
                                    onClick={() => setCancelTarget(card)}
                                    sx={{ textTransform: "none", fontWeight: 700 }}
                                  >
                                    Cancel card
                                  </Button>
                                </span>
                              </Tooltip>
                            )}
                          </Stack>
                        </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                      <CardMembershipOutlined
                        sx={{ fontSize: 35, color: "#CBD5E1", mb: 1 }}
                      />

                      <Typography sx={{ fontSize: 13 }} color="text.secondary">
                        {cards.length === 0
                          ? "No cards have been issued yet."
                          : "No cards match your filters."}
                      </Typography>
                    </TableCell>
                  </TableRow>
                )
              ) : filteredFines.length > 0 ? (
                filteredFines.map((fine) => (
                  <TableRow
                    key={fine.id}
                    hover
                    sx={{ "&:last-child td": { borderBottom: 0 } }}
                  >
                    <TableCell sx={{ py: 1.8 }}>
                      <Typography sx={{ fontSize: 13, fontWeight: 700 }} color="#17365D">
                        {fine.userFullName || "Unknown employee"}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Typography sx={{ fontSize: 13 }} color="text.secondary">
                        {fineTypeLabel(fine.type)}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Typography sx={{ fontSize: 13, fontWeight: 700 }} color="#17365D">
                        {formatCurrency(fine.amount)}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Chip
                        label={fine.status || "—"}
                        size="small"
                        color={fine.status === "Paid" ? "success" : "warning"}
                        sx={{ fontSize: 12, fontWeight: 600, minWidth: 70 }}
                      />
                    </TableCell>

                    <TableCell>
                      <Typography sx={{ fontSize: 13 }} color="text.secondary">
                        {formatDate(fine.date, "—")}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Typography sx={{ fontSize: 13 }} color="text.secondary">
                        {formatDate(fine.dueDate, "—")}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Tooltip title="View details">
                        <IconButton
                          size="small"
                          onClick={() => openDetails("fine", fine)}
                          sx={{ color: "#2563EB" }}
                        >
                          <VisibilityOutlined fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <PaidOutlined
                      sx={{ fontSize: 35, color: "#CBD5E1", mb: 1 }}
                    />

                    <Typography sx={{ fontSize: 13 }} color="text.secondary">
                      {fines.length === 0
                        ? "No fines have been issued yet."
                        : "No fines match your filters."}
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <DetailsDialog
        open={Boolean(details)}
        onClose={() => setDetails(null)}
        title={details?.kind === "fine" ? "Fine details" : "Card details"}
        loading={detailsLoading}
        error={detailsError}
        fields={
          details?.kind === "fine"
            ? [
                { label: "Employee", value: details.data.userFullName },
                { label: "Type", value: fineTypeLabel(details.data.type) },
                { label: "Amount", value: formatCurrency(details.data.amount) },
                { label: "Status", value: details.data.status },
                { label: "Method", value: details.data.method },
                { label: "Issued", value: formatDate(details.data.date || details.data.issuedAt, "—") },
                { label: "Due", value: formatDate(details.data.dueDate, "—") },
                {
                  label: "Blocks check-in",
                  value: details.data.blocksCheckIn ? "Yes" : "No",
                },
              ]
            : details
              ? [
                  { label: "Employee", value: details.data.userName },
                  { label: "Colour", value: details.data.color },
                  { label: "Source", value: details.data.source },
                  { label: "Status", value: details.data.status },
                  { label: "Issued", value: formatDate(details.data.date || details.data.issuedAt, "—") },
                ]
              : []
        }
      />

      <Dialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        maxWidth="xs"
        fullWidth
        slotProps={{ paper: { sx: { borderRadius: "14px" } } }}
      >
        <DialogTitle sx={{ color: "#17365D", fontWeight: 700 }}>
          Cancel this card?
        </DialogTitle>

        <DialogContent dividers>
          <Typography sx={{ fontSize: 13 }} color="text.secondary">
            The {cancelTarget?.color || ""} card for{" "}
            {cancelTarget?.userName || "this employee"} will be cancelled.
          </Typography>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setCancelTarget(null)}
            sx={{ textTransform: "none" }}
          >
            Keep card
          </Button>

          <Button
            variant="contained"
            color="error"
            onClick={handleCancelCard}
            disabled={cancelling}
            sx={{ textTransform: "none", fontWeight: 700 }}
          >
            {cancelling ? "Cancelling..." : "Cancel card"}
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
          sx={{ borderRadius: "10px" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
