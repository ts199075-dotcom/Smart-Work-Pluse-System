import { useCallback, useEffect, useState } from "react";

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
import rewardService from "../../../services/rewardService";
import { getMyAttendance } from "../../../services/attendanceService";
import {
  getCardColor,
  getCardStatusLabel,
} from "../../../utils/cardStyles";
import {
  formatTime,
  getValue,
  normalizeAttendanceRecord,
} from "../../../utils/attendance";

const formatMoney = (value) =>
  `${Number(value || 0).toLocaleString("en-US")} EGP`;

const attendanceStatusColor = (status) => {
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

function CardColorChip({ color }) {
  const style = getCardColor(color);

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

// The backend has no endpoint for a member's own fines (there is no
// FineController, and /api/Fine/GetAllFine returns 404), so this page never
// invents fine rows. The fines section states that it is unavailable instead.
function MemberFinesRewards() {
  const [cards, setCards] = useState([]);
  const [cardsLoading, setCardsLoading] = useState(true);
  const [cardsError, setCardsError] = useState("");
  const [settleOpen, setSettleOpen] = useState(false);
  const [settling, setSettling] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
  });

  const [records, setRecords] = useState([]);
  const [recordsLoading, setRecordsLoading] = useState(true);
  const [recordsError, setRecordsError] = useState("");

  // Rewards are live: GET /api/Reward/my-rewards and GET /api/Reward/summary
  // are open to any signed-in user. Only fines have no member endpoint.
  const [rewards, setRewards] = useState([]);
  const [rewardSummary, setRewardSummary] = useState(null);
  const [rewardsLoading, setRewardsLoading] = useState(true);
  const [rewardsError, setRewardsError] = useState("");

  const fetchRecords = useCallback(async () => {
    setRecordsLoading(true);

    try {
      const response = await getMyAttendance();
      const list = getValue(response, "data", "Data");

      if (!Array.isArray(list)) {
        throw new Error("Invalid attendance response from server.");
      }

      setRecords(
        list
          .map(normalizeAttendanceRecord)
          .sort((first, second) =>
            String(second.date).localeCompare(String(first.date))
          )
      );
      setRecordsError("");
    } catch (loadError) {
      setRecords([]);
      setRecordsError(
        loadError.message || "Failed to load your attendance records."
      );
    } finally {
      setRecordsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchRecords();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchRecords]);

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

  const fetchRewards = useCallback(async () => {
    setRewardsLoading(true);

    try {
      const [list, summary] = await Promise.all([
        rewardService.getMine(),
        rewardService.getMySummary(),
      ]);

      setRewards(Array.isArray(list) ? list : []);
      setRewardSummary(
        summary && typeof summary === "object" ? summary : null
      );
      setRewardsError("");
    } catch (loadError) {
      setRewards([]);
      setRewardSummary(null);
      setRewardsError(loadError.message || "Failed to load your rewards.");
    } finally {
      setRewardsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchRewards();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchRewards]);

  const refreshAll = () => {
    fetchCards();
    fetchRecords();
    fetchRewards();
  };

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

  return (
    <Box sx={{ width: "100%", minWidth: 0 }}>
      {/* Header */}
      <Box sx={{ mb: 2, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2 }}
      >
        <Box>
          <Typography variant="h3" sx={{ fontWeight: 700, mb: 0.4 }}>
            Fines & Rewards
          </Typography>

          <Typography sx={{ fontSize: 13 }} color="text.secondary">
            Everything earned or owed because of your attendance cards.
          </Typography>
        </Box>

        <Button
          variant="outlined"
          size="small"
          startIcon={<RefreshRounded />}
          onClick={refreshAll}
          disabled={cardsLoading || recordsLoading}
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
        Fines are not available from the backend yet: no endpoint returns a
        member&apos;s own fines. Your rewards, attendance cards and attendance
        records below are live.
      </Alert>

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
          value="—"
          subtitle="Not available from the backend yet"
          icon={<WarningAmberRounded />}
          color="#D97706"
          bg="#FEF3C7"
          iconPosition="start"
          hover={false}
        />

        <StatCard
          title="Paid fines"
          value="—"
          subtitle="Not available from the backend yet"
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
          <Stack direction="row" sx={{ alignItems: "center" }} spacing={1.5}>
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

            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: 12 }} color="text.secondary">
                Rewards
              </Typography>

              <Typography sx={{ fontSize: 16, fontWeight: 700, mt: 0.5 }}>
                {rewardsLoading || rewardsError
                  ? "\u2014"
                  : formatMoney(getValue(rewardSummary, "totalEarned", "TotalEarned"))}
              </Typography>

              <Typography sx={{ fontSize: 10, mt: 0.5 }} color="text.secondary">
                {rewardsLoading
                  ? "Reading your rewards."
                  : rewardsError
                    ? "Rewards could not be loaded."
                    : `${rewards.length} reward${rewards.length === 1 ? "" : "s"} earned`}
              </Typography>
            </Box>
          </Stack>
        </Card>
      </Box>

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
          direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mb: 2 }}
          spacing={1}
        >
          <Stack direction="row" sx={{ alignItems: "center" }} spacing={1}>
            <StyleRounded color="primary" fontSize="small" />

            <Typography sx={{ fontSize: 16, fontWeight: 700 }}>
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
          <Box sx={{ py: 4, display: "flex", justifyContent: "center" }}>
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
          <Box sx={{ textAlign: "center", py: 4 }}>
            <CheckCircleRounded
              sx={{ fontSize: 34, color: "success.main", mb: 1 }}
            />

            <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
              No active cards
            </Typography>

            <Typography sx={{ fontSize: 11, mt: 0.5 }} color="text.secondary">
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
                  key={item} sx={{ fontSize: 10, fontWeight: 700 }}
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

                <Typography sx={{ fontSize: 12 }}>
                  {card.source || "Attendance"}
                </Typography>

                <Typography sx={{ fontSize: 11 }}>
                  {formatDate(card.issuedAt)}
                </Typography>

                <Typography sx={{ fontSize: 11 }} color="text.secondary">
                  {getCardStatusLabel(card.status)}
                </Typography>
              </Box>
            ))}
          </>
        )}
      </Card>

      {/* My attendance records - live from
          GET /api/AttendanceRecordAndCard/GetAllAttendanceRecords */}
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
          direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mb: 2 }}
          spacing={1}
        >
          <Stack direction="row" sx={{ alignItems: "center" }} spacing={1}>
            <ReceiptLongRounded color="primary" fontSize="small" />

            <Typography sx={{ fontSize: 16, fontWeight: 700 }}>
              My attendance records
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
            onClick={fetchRecords}
            disabled={recordsLoading}
            sx={{ textTransform: "none", borderRadius: 1.5 }}
          >
            Refresh
          </Button>
        </Stack>

        {recordsLoading ? (
          <Box sx={{ py: 4, display: "flex", justifyContent: "center" }}>
            <CircularProgress size={26} />
          </Box>
        ) : recordsError ? (
          <Alert
            severity="error"
            sx={{ borderRadius: 1.5 }}
            action={
              <Button color="inherit" size="small" onClick={fetchRecords}>
                Retry
              </Button>
            }
          >
            {recordsError}
          </Alert>
        ) : records.length === 0 ? (
          <Box sx={{ textAlign: "center", py: 4 }}>
            <ReceiptLongRounded
              sx={{ fontSize: 34, color: "text.disabled", mb: 1 }}
            />

            <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
              No attendance records yet
            </Typography>

            <Typography sx={{ fontSize: 11, mt: 0.5 }} color="text.secondary">
              Records appear here after your first check-in.
            </Typography>
          </Box>
        ) : (
          <>
            <Box
              sx={{
                display: { xs: "none", md: "grid" },
                gridTemplateColumns: "1fr 1fr 1fr 1fr",
                gap: 1,
                pb: 1.25,
              }}
            >
              {["DATE", "CHECK IN", "CHECK OUT", "STATUS"].map((item) => (
                <Typography
                  key={item} sx={{ fontSize: 10, fontWeight: 700 }}
                  color="text.secondary"
                >
                  {item}
                </Typography>
              ))}
            </Box>

            <Divider />

            {records.slice(0, 10).map((record) => (
              <Box
                key={`${record.id}-${record.date}`}
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "1fr 1fr",
                    md: "1fr 1fr 1fr 1fr",
                  },
                  gap: 1,
                  alignItems: "center",
                  py: 1.5,
                }}
              >
                <Typography sx={{ fontSize: 12 }}>{formatDate(record.date)}</Typography>

                <Typography sx={{ fontSize: 12 }}>
                  {formatTime(record.checkInTime)}
                </Typography>

                <Typography sx={{ fontSize: 12 }}>
                  {formatTime(record.checkOutTime)}
                </Typography>

                <Box>
                  <Chip
                    label={record.status}
                    size="small"
                    color={attendanceStatusColor(record.status)}
                    variant={
                      record.status === "Not reported" ? "outlined" : "filled"
                    }
                    sx={{ height: 22, fontSize: 10, fontWeight: 600 }}
                  />
                </Box>
              </Box>
            ))}

            {records.length > 10 && (
              <Typography sx={{ fontSize: 10, mt: 1 }} color="text.secondary">
                Showing the 10 most recent of {records.length} records.
              </Typography>
            )}

            <Typography sx={{ fontSize: 10, mt: 1 }} color="text.secondary">
              The backend does not send the attendance status yet, so a row that
              arrives without one is shown as Not reported.
            </Typography>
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
          <Stack direction="row" sx={{ alignItems: "center", mb: 2 }} spacing={1}>
            <WarningAmberRounded color="warning" fontSize="small" />

            <Typography sx={{ fontSize: 16, fontWeight: 700 }}>
              Fines
            </Typography>
          </Stack>

          <Box sx={{ textAlign: "center", py: 5 }}>
            <WarningAmberRounded
              sx={{ fontSize: 38, color: "text.disabled", mb: 1 }}
            />

            <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
              Fines are not available yet
            </Typography>

            <Typography sx={{ fontSize: 12, mt: 0.5, maxWidth: 290, mx: "auto" }}
              color="text.secondary"
            >
              The backend has no endpoint that returns a member&apos;s own
              fines, so this section shows nothing instead of sample rows.
            </Typography>
          </Box>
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
          <Stack direction="row" sx={{ alignItems: "center", mb: 2 }} spacing={1}>
            <CardGiftcardRounded color="primary" fontSize="small" />

            <Typography sx={{ fontSize: 16, fontWeight: 700 }}>
              Rewards
            </Typography>
          </Stack>

          {rewardsLoading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
              <CircularProgress size={26} />
            </Box>
          ) : rewardsError ? (
            <Alert severity="error" sx={{ borderRadius: 2 }}>
              {rewardsError}
            </Alert>
          ) : rewards.length === 0 ? (
            <Box sx={{ textAlign: "center", py: 4 }}>
              <AccountBalanceWalletRounded
                sx={{ fontSize: 38, color: "text.disabled", mb: 1 }}
              />

              <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                No rewards yet
              </Typography>

              <Typography sx={{ fontSize: 11, mt: 0.7, maxWidth: 260, mx: "auto" }}
                color="text.secondary"
              >
                Green cards turn into rewards once you reach the threshold on
                your card record. Nothing has been earned so far.
              </Typography>
            </Box>
          ) : (
            <Stack spacing={1.25}>
              {rewards.map((reward, index) => {
                const createdAt = getValue(reward, "createdAt", "CreatedAt");
                const inPayroll = getValue(
                  reward,
                  "isIncludedInPayroll",
                  "IsIncludedInPayroll"
                );

                return (
                  <Box
                    key={getValue(reward, "id", "Id") ?? index}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 1.5,
                      p: 1.25,
                      border: "1px solid",
                      borderColor: "divider",
                      borderRadius: 2,
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
                        {formatMoney(getValue(reward, "amount", "Amount"))}
                      </Typography>

                      <Typography sx={{ fontSize: 11 }} color="text.secondary">
                        {createdAt
                          ? new Date(createdAt).toLocaleDateString("en-GB", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })
                          : "\u2014"}
                      </Typography>
                    </Box>

                    <Chip
                      size="small"
                      variant="outlined"
                      color={inPayroll ? "success" : "warning"}
                      label={inPayroll ? "In payroll" : "Pending payroll"}
                    />
                  </Box>
                );
              })}
            </Stack>
          )}
        </Card>
      </Box>

      {/* Settle confirmation */}
      <Dialog open={settleOpen} onClose={() => setSettleOpen(false)}>
        <DialogTitle>Settle your cards?</DialogTitle>

        <DialogContent>
          <Typography sx={{ fontSize: 13 }} color="text.secondary">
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