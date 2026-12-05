import { useEffect, useMemo, useState } from "react";

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";

import {
  CardMembershipOutlined,
  PaidOutlined,
  RestartAlt,
  SearchRounded,
  TrendingDownOutlined,
  WarningAmberOutlined,
} from "@mui/icons-material";

import PageHeader from "../../../components/common/PageHeader";
import StatCard from "../../../components/common/StatCard";
import adminService from "../../../services/adminService";
import { formatCurrency, formatDate } from "../../../utils/formatters";

const CARD_COLORS = ["All", "Green", "Blue", "Black", "Yellow"];
const CARD_STATUSES = ["All", "Active", "Cancelled", "Settled"];
const FINE_TYPES = ["All", "Blackcard", "Bluecard"];
const FINE_STATUSES = ["All", "Unpaid", "Paid"];

const cardColorChip = (color) => {
  switch (color) {
    case "Green":
      return { bgcolor: "#DCFCE7", color: "#15803D" };

    case "Blue":
      return { bgcolor: "#DBEAFE", color: "#1D4ED8" };

    case "Black":
      return { bgcolor: "#E2E8F0", color: "#1E293B" };

    case "Yellow":
      return { bgcolor: "#FEF9C3", color: "#A16207" };

    default:
      return { bgcolor: "#F1F5F9", color: "#64748B" };
  }
};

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
  borderRadius: 3,
};

export default function AdminDisciplinary() {
  const [cards, setCards] = useState([]);
  const [fines, setFines] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeTab, setActiveTab] = useState("cards");
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("");

  const loadDisciplinary = async () => {
    setLoading(true);

    try {
      const [cardsResponse, finesResponse] = await Promise.all([
        adminService.getCards(),
        adminService.getFines(),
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
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDisciplinary();
    }, 0);

    return () => clearTimeout(timer);
  }, []);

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

  const typeOptions = isCardsTab ? CARD_COLORS : FINE_TYPES;
  const statusOptions = isCardsTab ? CARD_STATUSES : FINE_STATUSES;

  return (
    <Box sx={{ pb: 4 }}>
      <PageHeader
        title="Disciplinary"
        subtitle="Review attendance cards and the fines issued from them."
        action={
          <Button
            variant="outlined"
            startIcon={<RestartAlt />}
            onClick={loadDisciplinary}
            disabled={loading}
            sx={{ borderRadius: 2, textTransform: "none", fontWeight: 700 }}
          >
            Refresh
          </Button>
        }
      />

      <Alert severity="info" sx={{ mb: 3, borderRadius: 2, alignItems: "center" }}>
        Cards and fines are read only here. Cards are issued automatically from
        attendance, and a fine is paid from the finance side.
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
      </Box>

      <Paper elevation={0} sx={{ ...panelStyle, p: { xs: 2, md: 2.5 } }}>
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

        <Stack
          direction={{ xs: "column", md: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", md: "center" }}
          spacing={1.5}
          sx={{ mb: 2 }}
        >
          <Box>
            <Typography fontSize={16} fontWeight={800} color="#17365D">
              {isCardsTab ? "Attendance Cards" : "Issued Fines"}
            </Typography>

            <Typography fontSize={12} color="text.secondary" sx={{ mt: 0.3 }}>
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
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRounded fontSize="small" />
                </InputAdornment>
              ),
            }}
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

        <Typography fontSize={12} color="text.secondary" sx={{ mb: 1.5 }}>
          {isCardsTab
            ? `Showing ${filteredCards.length} of ${cards.length} cards`
            : `Showing ${filteredFines.length} of ${fines.length} fines`}
        </Typography>

        <TableContainer sx={{ overflowX: "auto" }}>
          <Table sx={{ minWidth: 820 }}>
            <TableHead>
              <TableRow sx={{ bgcolor: "#F8FAFC" }}>
                {(isCardsTab
                  ? ["Employee", "Colour", "Source", "Status", "Issued"]
                  : ["Employee", "Type", "Amount", "Status", "Issued", "Due"]
                ).map((heading) => (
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
                ))}
              </TableRow>
            </TableHead>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell
                    colSpan={isCardsTab ? 5 : 6}
                    align="center"
                    sx={{ py: 6 }}
                  >
                    <CircularProgress size={26} sx={{ color: "#17365D" }} />

                    <Typography
                      fontSize={13}
                      color="text.secondary"
                      sx={{ mt: 1.5 }}
                    >
                      Loading {isCardsTab ? "cards" : "fines"}...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell
                    colSpan={isCardsTab ? 5 : 6}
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
                        <Typography
                          fontSize={13}
                          fontWeight={700}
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
                            fontSize: 11,
                            fontWeight: 700,
                            ...cardColorChip(card.color),
                          }}
                        />
                      </TableCell>

                      <TableCell>
                        <Typography fontSize={12} color="text.secondary">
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
                          sx={{ fontSize: 11, fontWeight: 600 }}
                        />
                      </TableCell>

                      <TableCell>
                        <Typography fontSize={12} color="text.secondary">
                          {formatDate(card.date, "—")}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                      <CardMembershipOutlined
                        sx={{ fontSize: 35, color: "#CBD5E1", mb: 1 }}
                      />

                      <Typography fontSize={13} color="text.secondary">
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
                      <Typography fontSize={13} fontWeight={700} color="#17365D">
                        {fine.userFullName || "Unknown employee"}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Typography fontSize={12} color="text.secondary">
                        {fineTypeLabel(fine.type)}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Typography fontSize={12} fontWeight={700} color="#17365D">
                        {formatCurrency(fine.amount)}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Chip
                        label={fine.status || "—"}
                        size="small"
                        color={fine.status === "Paid" ? "success" : "warning"}
                        sx={{ fontSize: 11, fontWeight: 600, minWidth: 70 }}
                      />
                    </TableCell>

                    <TableCell>
                      <Typography fontSize={12} color="text.secondary">
                        {formatDate(fine.date, "—")}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Typography fontSize={12} color="text.secondary">
                        {formatDate(fine.dueDate, "—")}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                    <PaidOutlined
                      sx={{ fontSize: 35, color: "#CBD5E1", mb: 1 }}
                    />

                    <Typography fontSize={13} color="text.secondary">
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
    </Box>
  );
}
