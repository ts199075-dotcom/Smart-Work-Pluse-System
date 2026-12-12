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
      setActiveCards(await cardService.getMyCards());
      setActiveCardsError("");
    } catch (loadError) {
      setActiveCards([]);
      setActiveCardsError(loadError.message || "Failed to load your cards.");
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
  // they are what the attendance page counts, so the cards shown here come from
  // the same place and the two screens agree.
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
        });
      });
    });

    return list.sort((first, second) =>
      String(second.issuedAt).localeCompare(String(first.issuedAt))
    );
  }, [records]);

  const cardCounts = issuedCards.reduce((accumulator, card) => {
    accumulator[card.color] = (accumulator[card.color] || 0) + 1;
    return accumulator;
  }, {});

  const cardTiles = [
    { color: "Green", value: 1, caption: "Arrival before 8:00" },
    { color: "Blue", value: 2, caption: "Arrival 8:00 to 9:00" },
    { color: "Black", value: 3, caption: "Arrival after 9:00" },
    { color: "Yellow", value: 4, caption: "Leave / other" },
  ]
    .filter((entry) => entry.value !== 4 || (cardCounts[4] || 0) > 0)
    .map((entry) => ({
      color: entry.color,
      count: cardCounts[entry.value] || 0,
      caption: entry.caption,
    }));

  const refreshAll = () => {
    fetchActiveCards();
    fetchRecords();
    fetchRewards();
  };

  const handleSettle = async () => {
    setSettling(true);

    try {
      await cardService.settleMyCards();
      setSettleOpen(false);
      setSnackbar({ open: true, message: "Your cards were settled." });
      fetchActiveCards();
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
        subtitle="Every card on your record, all months. Green and blue cards offset one for one; black cards are never offset."
        sx={{ mb: 2.5 }}
        action={
          <Button
            variant="outlined"
            size="small"
            onClick={() => setSettleOpen(true)}
            disabled={activeCardsLoading || activeCards.length === 0}
            title={
              activeCardsError
                ? "The active cards could not be read, so settling is unavailable."
                : undefined
            }
          >
            Settle my cards
          </Button>
        }
      >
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
        ) : issuedCards.length === 0 ? (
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
        ) : (
          <>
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

            <Typography
              sx={{
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                color: "text.secondary",
                mb: 1,
              }}
            >
              All cards on your record ({issuedCards.length})
            </Typography>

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
              {issuedCards.map((card) => (
                <IssuedCardTile
                  key={card.key}
                  color={card.color}
                  source="Attendance"
                  issuedAt={formatDate(card.issuedAt)}
                  sx={{ minHeight: 92 }}
                />
              ))}
            </Box>
          </>
        )}
      </SectionCard>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            lg: "1.15fr 0.85fr",
          },
          gap: 2,
          alignItems: "start",
          mb: 2.5,
        }}
      >
        <Card
          elevation={0}
          sx={{
            p: 2.25,
            border: "1px solid",
            borderColor: "divider",
            borderRadius: "12px",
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

            <Typography sx={{ fontSize: 13, mt: 0.5, maxWidth: 300, mx: "auto" }}
              color="text.secondary"
            >
              The backend has no endpoint that returns an employee's own fines.
              Finance and Admin can list them; your fines appear here once that
              endpoint exists.
            </Typography>
          </Box>
        </Card>

        <Card
          elevation={0}
          sx={{
            p: 2.25,
            border: "1px solid",
            borderColor: "divider",
            borderRadius: "12px",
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
            <Alert severity="error" sx={{ borderRadius: "10px" }}>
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

              <Typography sx={{ fontSize: 12, mt: 0.7, maxWidth: 260, mx: "auto" }}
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
                      borderRadius: "10px",
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
                        {formatMoney(getValue(reward, "amount", "Amount"))}
                      </Typography>

                      <Typography sx={{ fontSize: 12 }} color="text.secondary">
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