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
  MenuItem,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import {
  WarningAmberRounded,
  AccountBalanceWalletRounded,
  CardGiftcardRounded,
  ReceiptLongRounded,
  CheckCircleRounded,
  RefreshRounded,
} from "@mui/icons-material";

import StatCard from "../../../components/common/StatCard";
import PageHeader from "../../../components/common/PageHeader";
import StatusPill from "../../../components/common/StatusPill";
import SectionCard from "../../../components/common/SectionCard";
import {
  AttendanceCardTile,
  IssuedCardTile,
} from "../../../components/common/AttendanceCardTile";
import cardService from "../../../services/cardService";
import rewardService from "../../../services/rewardService";
import { getMyAttendance } from "../../../services/attendanceService";
import {
  formatTime,
  getValue,
  normalizeAttendanceRecord,
  toAttendanceList,
} from "../../../utils/attendance";

const formatMoney = (value) =>
  `${Number(value || 0).toLocaleString("en-US")} EGP`;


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

function MemberFinesRewards() {
  // Only the cards that are still active: this is what the settle action works
  // on, and the cards endpoint returns nothing else.
  const [activeCards, setActiveCards] = useState([]);
  const [activeCardsLoading, setActiveCardsLoading] = useState(true);
  const [activeCardsError, setActiveCardsError] = useState("");
  const [settleOpen, setSettleOpen] = useState(false);
  const [settling, setSettling] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
  });

  const [records, setRecords] = useState([]);
  const [recordsLoading, setRecordsLoading] = useState(true);
  const [recordsError, setRecordsError] = useState("");

  // The list opens on the current month, because that is what a member looks
  // at day to day; the filter lets the whole record be read when needed.
  const [monthFilter, setMonthFilter] = useState(() => {
    const now = new Date();

    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const [cardStatusFilter, setCardStatusFilter] = useState("All");

  const [rewards, setRewards] = useState([]);
  const [rewardSummary, setRewardSummary] = useState(null);
  const [rewardsLoading, setRewardsLoading] = useState(true);
  const [rewardsError, setRewardsError] = useState("");

  const fetchRecords = useCallback(async () => {
    setRecordsLoading(true);

    try {
      const response = await getMyAttendance();
      const list = toAttendanceList(response);

      if (!list) {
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

  const fetchActiveCards = useCallback(async () => {
    setActiveCardsLoading(true);

    try {
      const list = await cardService.getMyCards();

      setActiveCards(list);
      setActiveCardsError("");

      return list;
    } catch (loadError) {
      setActiveCards([]);
      setActiveCardsError(loadError.message || "Failed to load your cards.");

      return null;
    } finally {
      setActiveCardsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchActiveCards();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchActiveCards]);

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

  // The cards endpoint only answers with cards that are still active, so a card
  // that was settled against another one drops out of it. The attendance
  // records carry every card that was ever issued with its colour and date, and
  // they are what the attendance page counts, so the list here comes from the
  // same place. The tiles count the active cards only, so settling visibly
  // changes them.
  const issuedCards = useMemo(() => {
    const list = [];

    records.forEach((record) => {
      (Array.isArray(record.cards) ? record.cards : []).forEach((card, index) => {
        const color = Number(getValue(card, "color", "Color"));

        if (!color) return;

        list.push({
          key: `${record.id}-${index}`,
          color,
          issuedAt: getValue(card, "issuedAt", "IssuedAt") || record.date,
          month: String(record.date || "").slice(0, 7),
        });
      });
    });

    return list.sort((first, second) =>
      String(second.issuedAt).localeCompare(String(first.issuedAt))
    );
  }, [records]);

  const countActiveColors = (list) =>
    (Array.isArray(list) ? list : []).reduce((accumulator, card) => {
      const color = Number(getValue(card, "color", "Color"));

      if (!color) return accumulator;

      accumulator[color] = (accumulator[color] || 0) + 1;

      return accumulator;
    }, {});

  const activeCounts = countActiveColors(activeCards);

  // Settling matches one green card with one blue card, so it can only do
  // something when both are still active.
  const pairsToSettle = Math.min(activeCounts[1] || 0, activeCounts[2] || 0);

  // The active card payload carries no id, and neither does a card inside an
  // attendance record, so a card is matched to the active list by its colour
  // and the exact moment it was issued. The count is kept so duplicates (a few
  // black cards from one absence) match one for one.
  const activeCardKeys = useMemo(() => {
    const counts = new Map();

    activeCards.forEach((card) => {
      const color = Number(getValue(card, "color", "Color"));
      const issuedAt = new Date(getValue(card, "issuedAt", "IssuedAt")).getTime();

      if (!color || Number.isNaN(issuedAt)) return;

      const key = `${color}|${issuedAt}`;

      counts.set(key, (counts.get(key) || 0) + 1);
    });

    return counts;
  }, [activeCards]);

  // When the active list cannot be read, the status of a card is unknown, so
  // nothing is labelled instead of calling every card inactive.
  const activeStateKnown = !activeCardsLoading && !activeCardsError;

  const cardsWithState = useMemo(() => {
    const remaining = new Map(activeCardKeys);

    return issuedCards.map((card) => {
      const key = `${card.color}|${new Date(card.issuedAt).getTime()}`;
      const left = remaining.get(key) || 0;

      if (left > 0) {
        remaining.set(key, left - 1);

        return { ...card, isActive: true };
      }

      return { ...card, isActive: false };
    });
  }, [issuedCards, activeCardKeys]);

  const monthOptions = useMemo(() => {
    const months = [
      ...new Set(cardsWithState.map((card) => card.month).filter(Boolean)),
    ];

    return months.sort().reverse();
  }, [cardsWithState]);

  const formatMonthOption = (value) => {
    if (value === "all") return "All months";

    const [year, month] = value.split("-").map(Number);

    if (!year || !month) return value;

    return new Date(year, month - 1, 1).toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
  };

  const visibleCards = cardsWithState.filter((card) => {
    const matchesMonth = monthFilter === "all" || card.month === monthFilter;

    const matchesStatus =
      cardStatusFilter === "All" ||
      (cardStatusFilter === "Active" ? card.isActive : !card.isActive);

    return matchesMonth && matchesStatus;
  });

  const cardTiles = [
    { color: "Green", value: 1, caption: "Arrival before 8:00" },
    { color: "Blue", value: 2, caption: "Arrival 8:00 to 9:00" },
    { color: "Black", value: 3, caption: "Arrival after 9:00" },
    { color: "Yellow", value: 4, caption: "Leave / other" },
  ]
    .filter((entry) => entry.value !== 4 || (activeCounts[4] || 0) > 0)
    .map((entry) => ({
      color: entry.color,
      count: activeCounts[entry.value] || 0,
      caption: entry.caption,
    }));

  const refreshAll = () => {
    fetchActiveCards();
    fetchRecords();
    fetchRewards();
  };

  const handleSettle = async () => {
    setSettling(true);

    const before = countActiveColors(activeCards);

    try {
      await cardService.settleMyCards();

      setSettleOpen(false);

      // The settle endpoint answers only "success" and a message, with no
      // counts, so what changed is read back from the active cards: the
      // difference is what stopped being active.
      const after = await fetchActiveCards();

      if (!after) {
        setSnackbar({
          open: true,
          message:
            "Your cards were settled, but the active cards could not be read back. Refresh to see what is left.",
        });

        return;
      }

      const afterCounts = countActiveColors(after);
      const settledGreen = Math.max(
        0,
        (before[1] || 0) - (afterCounts[1] || 0)
      );
      const settledBlue = Math.max(0, (before[2] || 0) - (afterCounts[2] || 0));

      setSnackbar({
        open: true,
        message:
          settledGreen > 0
            ? `Settled ${settledGreen} green card${settledGreen === 1 ? "" : "s"} against ${settledBlue} blue card${settledBlue === 1 ? "" : "s"}. Still active: ${afterCounts[1] || 0} green, ${afterCounts[2] || 0} blue.`
            : "The request went through, but no card changed state. Nothing was offset.",
      });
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
      <PageHeader
        title="Fines & rewards"
        subtitle="Everything earned or owed because of your attendance cards."
        action={
          <Button
            variant="outlined"
            size="small"
            startIcon={<RefreshRounded />}
            onClick={refreshAll}
            disabled={activeCardsLoading || recordsLoading}
          >
            Refresh
          </Button>
        }
      />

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
          subtitle="Not available yet"
          icon={<WarningAmberRounded />}
          color="#D97706"
          bg="#FEF3C7"
          iconPosition="start"
          hover={false}
        />

        <StatCard
          title="Paid fines"
          value="—"
          subtitle="Not available yet"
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
            borderRadius: "12px",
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
                borderRadius: "8px",
              }}
            >
              <CardGiftcardRounded />
            </Avatar>

            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: 13 }} color="text.secondary">
                Rewards
              </Typography>

              <Typography sx={{ fontSize: 16, fontWeight: 700, mt: 0.5 }}>
                {rewardsLoading || rewardsError
                  ? "\u2014"
                  : formatMoney(getValue(rewardSummary, "totalEarned", "TotalEarned"))}
              </Typography>

              <Typography sx={{ fontSize: 11, mt: 0.5 }} color="text.secondary">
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

      <SectionCard
        title="My attendance cards"
        subtitle="The tiles count the cards that are still active. Settling matches a green card with a blue card, one for one; black cards are never offset."
        sx={{ mb: 2.5 }}
        action={
          <Button
            variant="outlined"
            size="small"
            onClick={() => setSettleOpen(true)}
            disabled={activeCardsLoading || pairsToSettle === 0}
            title={
              activeCardsError
                ? "The active cards could not be read, so settling is unavailable."
                : pairsToSettle === 0
                  ? "Settling matches one green card with one blue card, so it needs at least one of each still active."
                  : undefined
            }
          >
            Settle my cards
          </Button>
        }
      >
        {activeCardsLoading ? (
          <Box sx={{ py: 4, display: "flex", justifyContent: "center" }}>
            <CircularProgress size={26} />
          </Box>
        ) : activeCardsError ? (
          <Alert
            severity="error"
            sx={{ mb: 2.5 }}
            action={
              <Button color="inherit" size="small" onClick={fetchActiveCards}>
                Retry
              </Button>
            }
          >
            {activeCardsError}
          </Alert>
        ) : (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "repeat(2, minmax(0, 1fr))",
                md: "repeat(4, minmax(0, 1fr))",
              },
              gap: 1.5,
              mb: 2.5,
            }}
          >
            {cardTiles.map((tile) => (
              <AttendanceCardTile
                key={tile.color}
                color={tile.color}
                count={tile.count}
                caption={tile.caption}
              />
            ))}
          </Box>
        )}

        <Divider sx={{ mb: 2 }} />

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          sx={{ alignItems: { xs: "stretch", sm: "center" }, mb: 1.5 }}
        >
          <Typography sx={{ fontSize: 16, fontWeight: 700, flex: 1 }}>
            Cards on your record
          </Typography>

          <TextField
            select
            size="small"
            label="Month"
            value={monthFilter}
            onChange={(event) => setMonthFilter(event.target.value)}
            sx={{ minWidth: 170 }}
          >
            <MenuItem value="all">{formatMonthOption("all")}</MenuItem>

            {monthOptions.map((month) => (
              <MenuItem key={month} value={month}>
                {formatMonthOption(month)}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            size="small"
            label="Status"
            value={cardStatusFilter}
            onChange={(event) => setCardStatusFilter(event.target.value)}
            disabled={!activeStateKnown}
            sx={{ minWidth: 160 }}
          >
            <MenuItem value="All">All</MenuItem>
            <MenuItem value="Active">Active</MenuItem>
            <MenuItem value="NotActive">Not active</MenuItem>
          </TextField>
        </Stack>

        <Typography sx={{ fontSize: 12, mb: 1.5 }} color="text.secondary">
          {recordsLoading
            ? "Reading your attendance records..."
            : `Showing ${visibleCards.length} of ${cardsWithState.length} cards.`}
          {activeStateKnown
            ? " A card counts as not active when the cards endpoint no longer returns it; that endpoint cannot say whether it was settled or cancelled."
            : ""}
        </Typography>

        {recordsLoading ? (
          <Box sx={{ py: 4, display: "flex", justifyContent: "center" }}>
            <CircularProgress size={26} />
          </Box>
        ) : recordsError ? (
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={fetchRecords}>
                Retry
              </Button>
            }
          >
            {recordsError}
          </Alert>
        ) : cardsWithState.length === 0 ? (
          <Box sx={{ textAlign: "center", py: 4 }}>
            <CheckCircleRounded
              sx={{ fontSize: 34, color: "success.main", mb: 1 }}
            />

            <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
              No cards yet
            </Typography>

            <Typography sx={{ fontSize: 13, mt: 0.5 }} color="text.secondary">
              A card appears here as soon as one is issued from your attendance.
            </Typography>
          </Box>
        ) : visibleCards.length === 0 ? (
          <Box sx={{ textAlign: "center", py: 4 }}>
            <CardGiftcardRounded
              sx={{ fontSize: 34, color: "text.disabled", mb: 1 }}
            />

            <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
              No cards match this filter
            </Typography>

            <Typography sx={{ fontSize: 13, mt: 0.5 }} color="text.secondary">
              Try another month, or set the status to All.
            </Typography>
          </Box>
        ) : (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "repeat(2, minmax(0, 1fr))",
                sm: "repeat(3, minmax(0, 1fr))",
                lg: "repeat(4, minmax(0, 1fr))",
              },
              gap: 1.5,
            }}
          >
            {visibleCards.map((card) => (
              <IssuedCardTile
                key={card.key}
                color={card.color}
                source="Attendance"
                issuedAt={formatDate(card.issuedAt)}
                status={
                  activeStateKnown
                    ? card.isActive
                      ? "Active"
                      : "Not active"
                    : undefined
                }
                sx={{ minHeight: 92 }}
              />
            ))}
          </Box>
        )}
      </SectionCard>

      <Card
        elevation={0}
        sx={{
          p: 2.25,
          border: "1px solid",
          borderColor: "divider",
          borderRadius: "12px",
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
              sx={{ height: 20, fontSize: 11 }}
            />
          </Stack>

          <Button
            variant="outlined"
            size="small"
            onClick={fetchRecords}
            disabled={recordsLoading}
            sx={{ textTransform: "none", borderRadius: "8px" }}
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
            sx={{ borderRadius: "8px" }}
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

            <Typography sx={{ fontSize: 12, mt: 0.5 }} color="text.secondary">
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
                  key={item} sx={{ fontSize: 11, fontWeight: 700 }}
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
                <Typography sx={{ fontSize: 13 }}>{formatDate(record.date)}</Typography>

                <Typography sx={{ fontSize: 13 }}>
                  {formatTime(record.checkInTime)}
                </Typography>

                <Typography sx={{ fontSize: 13 }}>
                  {formatTime(record.checkOutTime)}
                </Typography>

                <Box>
                  <StatusPill status={record.status} />
                </Box>
              </Box>
            ))}

            {records.length > 10 && (
              <Typography sx={{ fontSize: 11, mt: 1 }} color="text.secondary">
                Showing the 10 most recent of {records.length} records.
              </Typography>
            )}

          </>
        )}
      </Card>

      <Dialog open={settleOpen} onClose={() => setSettleOpen(false)}>
        <DialogTitle>Settle your cards?</DialogTitle>

        <DialogContent>
          <Typography sx={{ fontSize: 13 }} color="text.secondary">
            {`This matches ${pairsToSettle} green card${pairsToSettle === 1 ? "" : "s"} with ${pairsToSettle} blue card${pairsToSettle === 1 ? "" : "s"}, and both sides become settled. Black and yellow cards are not touched. The tiles above count the active cards, so they drop by that number, and the cards that change are marked Not active in the list.`}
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