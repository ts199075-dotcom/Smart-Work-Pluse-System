import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Snackbar,
  Stack,
  Typography,
} from "@mui/material";

import {
  WarningAmberRounded,
  AccountBalanceWalletRounded,
  CardGiftcardRounded,
  ReceiptLongRounded,
  CheckCircleRounded,
  RefreshRounded,
  StyleRounded,
} from "@mui/icons-material";

import StatCard from "../../../components/common/StatCard";
import cardService from "../../../services/cardService";
import { formatCurrency } from "../../../utils/formatters";

const statusStyles = {
  Unpaid: { color: "#B45309", background: "#FEF3C7" },
  Paid: { color: "#15803D", background: "#DCFCE7" },
  "Not available": { color: "#64748B", background: "#F1F5F9" },
};

function StatusChip({ status }) {
  const style = statusStyles[status] || statusStyles["Not available"];

  return (
    <Chip
      label={status}
      size="small"
      sx={{
        height: 23,
        fontSize: 10,
        fontWeight: 600,
        borderRadius: 1.5,
        color: style.color,
        bgcolor: style.background,
      }}
    />
  );
}

const formatDate = (date) => {
  if (!date) return "Not specified";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "Not specified";

  return parsedDate.toLocaleDateString("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getFineType = (type) => {
  const value = Number(type);

  if (value === 1) return "Black card fine";
  if (value === 2) return "Blue card fine";

  return "Fine";
};

const getFineStatus = (status) => {
  const value = Number(status);

  if (value === 1) return "Unpaid";
  if (value === 2) return "Paid";

  return "Not available";
};

// CardColor on the backend: 1 Green, 2 Blue, 3 Black, 4 Yellow.
const CARD_COLORS = {
  1: { label: "Green", color: "#15803D", bg: "#DCFCE7" },
  2: { label: "Blue", color: "#1D4ED8", bg: "#DBEAFE" },
  3: { label: "Black", color: "#0F172A", bg: "#E2E8F0" },
  4: { label: "Yellow", color: "#B45309", bg: "#FEF3C7" },
};

// CardStatus on the backend: 1 Active, 2 Cancelled, 3 Settled.
const CARD_STATUSES = {
  1: "Active",
  2: "Cancelled",
  3: "Settled",
};

function CardColorChip({ color }) {
  const style = CARD_COLORS[Number(color)] || {
    label: "Unknown",
    color: "#64748B",
    bg: "#F1F5F9",
  };

  return (
    <Chip
      label={`${style.label} card`}
      size="small"
      sx={{
        height: 23,
        fontSize: 10,
        fontWeight: 600,
        borderRadius: 1.5,
        color: style.color,
        bgcolor: style.bg,
      }}
    />
  );
}

// The backend has no endpoint for a member's own fines yet: there is no
// FineController, and /api/Fine/GetAllFine returns 404. Until one exists the
// page shows sample rows and says so, instead of failing on every load.
const PREVIEW_FINES = [
  {
    id: "preview-1",
    type: 2,
    amount: 100,
    status: 1,
    issuedAt: "2026-11-18",
    dueDate: "2026-11-30",
    method: "Cash",
    blocksCheckIn: false,
  },
  {
    id: "preview-2",
    type: 1,
    amount: 150,
    status: 1,
    issuedAt: "2026-11-24",
    dueDate: "2026-12-08",
    method: "Payroll",
    blocksCheckIn: true,
  },
  {
    id: "preview-3",
    type: 2,
    amount: 100,
    status: 2,
    issuedAt: "2026-10-30",
    dueDate: "2026-11-10",
    method: "Cash",
    blocksCheckIn: false,
  },
];

function MemberFinesRewards() {
  const [fines] = useState(PREVIEW_FINES);
  const [loading] = useState(false);
  const [error] = useState("");
  const [cards, setCards] = useState([]);
  const [cardsLoading, setCardsLoading] = useState(true);
  const [cardsError, setCardsError] = useState("");
  const [settleOpen, setSettleOpen] = useState(false);
  const [settling, setSettling] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
  });

  const fetchFines = () => {
    setSnackbar({ open: true, message: "Preview data only." });
  };

  const fetchCards = useCallback(async () => {
    setCardsLoading(true);

    try {
      setCards(await cardService.getMyCards());
      setCardsError("");
    } catch (loadError) {
      setCards([]);
      setCardsError(loadError.message || "Failed to load your cards.");
    } finally {
      setCardsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCards();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchCards]);

  const handleSettle = async () => {
    setSettling(true);

    try {
      await cardService.settleMyCards();
      setSettleOpen(false);
      setSnackbar({ open: true, message: "Your cards were settled." });
      fetchCards();
    } catch (settleError) {
      setSettleOpen(false);
      setSnackbar({
        open: true,
        message: settleError.message || "Failed to settle your cards.",
      });
    } finally {
      setSettling(false);
    }
  };

  const unpaidFines = useMemo(
    () => fines.filter((fine) => Number(fine.status) === 1),
    [fines]
  );

  const paidFines = useMemo(
    () => fines.filter((fine) => Number(fine.status) === 2),
    [fines]
  );

  const unpaidTotal = useMemo(
    () =>
      unpaidFines.reduce(
        (total, fine) => total + Number(fine.amount || 0),
        0
      ),
    [unpaidFines]
  );

  const hasBlockingFine = unpaidFines.some(
    (fine) => fine.blocksCheckIn === true || fine.BlocksCheckIn === true
  );

  const getValue = (item, camelCase, pascalCase) =>
    item?.[camelCase] ?? item?.[pascalCase];

  return (
    <Box sx={{ width: "100%", minWidth: 0 }}>
      {/* Header */}
      <Box
        mb={2}
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        gap={2}
      >
        <Box>
          <Typography variant="h3" fontWeight={700} mb={0.4}>
            Fines & Rewards
          </Typography>

          <Typography fontSize={13} color="text.secondary">
            Everything earned or owed because of your attendance cards.
          </Typography>
        </Box>

        <Button
          variant="outlined"
          size="small"
          startIcon={<RefreshRounded />}
          onClick={fetchFines}
          disabled={loading}
          sx={{
            textTransform: "none",
            borderRadius: 1.5,
            flexShrink: 0,
          }}
        >
          Refresh
        </Button>
      </Box>

      {/* Preview notice */}
      <Alert severity="info" sx={{ py: 0, mb: 2, borderRadius: 1.5, alignItems: "center", "& .MuiAlert-message": { py: 0.8, fontSize: 12 }, "& .MuiAlert-icon": { py: 0.8, mr: 1 } }}>
        Preview only: your own fines are not available from the backend yet.
        The rows below are samples.
      </Alert>

      {/* Information Alert */}
      {!loading && !error && (
        <Alert
          severity={hasBlockingFine ? "warning" : "success"}
          icon={
            hasBlockingFine ? (
              <WarningAmberRounded sx={{ fontSize: 17 }} />
            ) : (
              <CheckCircleRounded sx={{ fontSize: 17 }} />
            )
          }
          sx={{
            py: 0,
            mb: 2,
            borderRadius: 1.5,
            alignItems: "center",
            "& .MuiAlert-message": {
              py: 0.8,
              fontSize: 12,
            },
            "& .MuiAlert-icon": {
              py: 0.8,
              mr: 1,
            },
          }}
        >
          {hasBlockingFine
            ? "You have an unpaid fine that blocks your check-in."
            : "No fine is currently blocking your check-in."}
        </Alert>
      )}

      {/* Summary Cards */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(3, minmax(0, 1fr))",
          },
          gap: 1.75,
          mb: 2.5,
        }}
      >
        <StatCard
          title="Unpaid fines"
          value={formatCurrency(unpaidTotal)}
          subtitle={`${unpaidFines.length} unpaid ${
            unpaidFines.length === 1 ? "fine" : "fines"
          }`}
          icon={<WarningAmberRounded />}
          color="#D97706"
          bg="#FEF3C7"
          iconPosition="start"
          hover={false}
        />

        <StatCard
          title="Paid fines"
          value={formatCurrency(
            paidFines.reduce(
              (total, fine) => total + Number(fine.amount || 0),
              0
            )
          )}
          subtitle={`${paidFines.length} paid ${
            paidFines.length === 1 ? "fine" : "fines"
          }`}
          icon={<AccountBalanceWalletRounded />}
          color="#2563EB"
          bg="#DBEAFE"
          iconPosition="start"
          hover={false}
        />

        <Card
          elevation={0}
          sx={{
            p: 2,
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 2.5,
            minHeight: 112,
          }}
        >
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Avatar
              variant="rounded"
              sx={{
                width: 38,
                height: 38,
                bgcolor: "#DCFCE7",
                color: "#16A34A",
                borderRadius: 1.5,
              }}
            >
              <CardGiftcardRounded />
            </Avatar>

            <Box flex={1} minWidth={0}>
              <Typography fontSize={12} color="text.secondary">
                Rewards
              </Typography>

              <Typography fontSize={16} fontWeight={700} mt={0.5}>
                Not available
              </Typography>

              <Typography fontSize={10} color="text.secondary" mt={0.5}>
                Reward records are not connected yet.
              </Typography>
            </Box>
          </Stack>
        </Card>
      </Box>

      {/* Error */}
      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2, borderRadius: 2 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={fetchFines}
            >
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {/* My attendance cards - live from GET /api/Card/GetAllCards */}
      <Card
        elevation={0}
        sx={{
          p: 2.25,
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 2.5,
          mb: 2.5,
          minWidth: 0,
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          spacing={1}
          mb={2}
        >
          <Stack direction="row" alignItems="center" spacing={1}>
            <StyleRounded color="primary" fontSize="small" />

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
            onClick={() => setSettleOpen(true)}
            disabled={cardsLoading || cards.length === 0}
            sx={{ textTransform: "none", borderRadius: 1.5 }}
          >
            Settle my cards
          </Button>
        </Stack>

        {cardsLoading ? (
          <Box py={4} display="flex" justifyContent="center">
            <CircularProgress size={26} />
          </Box>
        ) : cardsError ? (
          <Alert
            severity="error"
            sx={{ borderRadius: 1.5 }}
            action={
              <Button color="inherit" size="small" onClick={fetchCards}>
                Retry
              </Button>
            }
          >
            {cardsError}
          </Alert>
        ) : cards.length === 0 ? (
          <Box textAlign="center" py={4}>
            <CheckCircleRounded
              sx={{ fontSize: 34, color: "success.main", mb: 1 }}
            />

            <Typography fontSize={13} fontWeight={600}>
              No active cards
            </Typography>

            <Typography fontSize={11} color="text.secondary" mt={0.5}>
              You have no attendance cards on your record right now.
            </Typography>
          </Box>
        ) : (
          <>
            <Box
              sx={{
                display: { xs: "none", md: "grid" },
                gridTemplateColumns: "1fr 1.2fr 1fr 0.8fr",
                gap: 1,
                pb: 1.25,
              }}
            >
              {["CARD", "SOURCE", "ISSUED", "STATUS"].map((item) => (
                <Typography
                  key={item}
                  fontSize={10}
                  fontWeight={700}
                  color="text.secondary"
                >
                  {item}
                </Typography>
              ))}
            </Box>

            <Divider />

            {cards.map((card, index) => (
              <Box
                key={`${card.issuedAt}-${index}`}
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "1fr 1fr",
                    md: "1fr 1.2fr 1fr 0.8fr",
                  },
                  gap: 1,
                  alignItems: "center",
                  py: 1.5,
                }}
              >
                <Box>
                  <CardColorChip color={card.color} />
                </Box>

                <Typography fontSize={12}>
                  {card.source || "Attendance"}
                </Typography>

                <Typography fontSize={11}>
                  {formatDate(card.issuedAt)}
                </Typography>

                <Typography fontSize={11} color="text.secondary">
                  {CARD_STATUSES[Number(card.status)] || "Unknown"}
                </Typography>
              </Box>
            ))}
          </>
        )}
      </Card>

      {/* Main Content */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            lg: "1.15fr 0.85fr",
          },
          gap: 2,
          alignItems: "start",
        }}
      >
        {/* Fines */}
        <Card
          elevation={0}
          sx={{
            p: 2.25,
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 2.5,
            minWidth: 0,
          }}
        >
          <Stack direction="row" alignItems="center" spacing={1} mb={2}>
            <WarningAmberRounded color="warning" fontSize="small" />

            <Typography fontSize={16} fontWeight={700}>
              Fines
            </Typography>
          </Stack>

          {loading ? (
            <Box py={5} display="flex" justifyContent="center">
              <CircularProgress size={28} />
            </Box>
          ) : !error && fines.length === 0 ? (
            <Box textAlign="center" py={5}>
              <CheckCircleRounded
                sx={{ fontSize: 38, color: "success.main", mb: 1 }}
              />

              <Typography fontSize={14} fontWeight={600}>
                No fines found
              </Typography>

              <Typography fontSize={12} color="text.secondary" mt={0.5}>
                You currently have no recorded fines.
              </Typography>
            </Box>
          ) : (
            !error && (
              <>
                {/* Table Header */}
                <Box
                  sx={{
                    display: { xs: "none", md: "grid" },
                    gridTemplateColumns: "1.4fr 0.8fr 1fr 0.8fr 0.8fr",
                    gap: 1,
                    pb: 1.25,
                  }}
                >
                  {["TYPE", "AMOUNT", "DUE", "STATUS", "ACTION"].map(
                    (item) => (
                      <Typography
                        key={item}
                        fontSize={10}
                        fontWeight={700}
                        color="text.secondary"
                      >
                        {item}
                      </Typography>
                    )
                  )}
                </Box>

                <Divider />

                {fines.map((fine) => {
                  const id = getValue(fine, "id", "Id");
                  const type = getValue(fine, "type", "Type");
                  const amount = getValue(fine, "amount", "Amount");
                  const status = getValue(fine, "status", "Status");
                  const issuedAt = getValue(fine, "issuedAt", "IssuedAt");
                  const dueDate = getValue(fine, "dueDate", "DueDate");
                  const method = getValue(fine, "method", "Method");

                  const fineStatus = getFineStatus(status);

                  return (
                    <Box
                      key={id}
                      sx={{
                        display: "grid",
                        gridTemplateColumns: {
                          xs: "1fr 1fr",
                          md: "1.4fr 0.8fr 1fr 0.8fr 0.8fr",
                        },
                        gap: 1,
                        alignItems: "center",
                        py: 1.5,
                      }}
                    >
                      <Box>
                        <Typography fontSize={12} fontWeight={600}>
                          {getFineType(type)}
                        </Typography>

                        <Typography
                          fontSize={10}
                          color="text.secondary"
                          mt={0.4}
                        >
                          {method || `Issued ${formatDate(issuedAt)}`}
                        </Typography>
                      </Box>

                      <Typography fontSize={12} fontWeight={600}>
                        {formatCurrency(amount)}
                      </Typography>

                      <Typography fontSize={11}>
                        {formatDate(dueDate)}
                      </Typography>

                      <Box>
                        <StatusChip status={fineStatus} />
                      </Box>

                      <Box>
                        {fineStatus === "Unpaid" ? (
                          <Button
                            variant="outlined"
                            size="small"
                            disabled
                            sx={{
                              minWidth: 0,
                              px: 1,
                              py: 0.45,
                              fontSize: 10,
                              borderRadius: 1.5,
                              textTransform: "none",
                            }}
                          >
                            Pay unavailable
                          </Button>
                        ) : (
                          <Button
                            size="small"
                            startIcon={
                              <ReceiptLongRounded sx={{ fontSize: 14 }} />
                            }
                            onClick={() =>
                              setSnackbar({
                                open: true,
                                message: `Fine #${id} · ${method || "Payment method not specified"}`,
                              })
                            }
                            sx={{
                              minWidth: 0,
                              px: 0.5,
                              fontSize: 10,
                              textTransform: "none",
                            }}
                          >
                            Details
                          </Button>
                        )}
                      </Box>
                    </Box>
                  );
                })}
              </>
            )
          )}
        </Card>

        {/* Rewards */}
        <Card
          elevation={0}
          sx={{
            p: 2.25,
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 2.5,
            minWidth: 0,
          }}
        >
          <Stack direction="row" alignItems="center" spacing={1} mb={2}>
            <CardGiftcardRounded color="primary" fontSize="small" />

            <Typography fontSize={16} fontWeight={700}>
              Rewards
            </Typography>
          </Stack>

          <Box textAlign="center" py={4}>
            <AccountBalanceWalletRounded
              sx={{ fontSize: 38, color: "text.disabled", mb: 1 }}
            />

            <Typography fontSize={13} fontWeight={600}>
              No reward data available
            </Typography>

            <Typography
              fontSize={11}
              color="text.secondary"
              mt={0.7}
              maxWidth={250}
              mx="auto"
            >
              Reward history and balance will appear here once the rewards
              service is available.
            </Typography>
          </Box>
        </Card>
      </Box>

      {/* Settle confirmation */}
      <Dialog open={settleOpen} onClose={() => setSettleOpen(false)}>
        <DialogTitle>Settle your cards?</DialogTitle>

        <DialogContent>
          <Typography fontSize={13} color="text.secondary">
            This marks every active attendance card on your record as settled.
            Cards that already turned into fines are not affected.
          </Typography>
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setSettleOpen(false)}>Cancel</Button>

          <Button
            variant="contained"
            onClick={handleSettle}
            disabled={settling}
          >
            {settling ? "Settling..." : "Settle cards"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Feedback */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar({ open: false, message: "" })}
        message={snackbar.message}
      />
    </Box>
  );
}

export default MemberFinesRewards;