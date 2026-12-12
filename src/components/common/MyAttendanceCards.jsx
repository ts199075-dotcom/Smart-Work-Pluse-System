import { useEffect, useMemo, useState } from "react";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from "@mui/material";

import { CardGiftcard } from "@mui/icons-material";

import cardService from "../../services/cardService";
import { getCardStatusLabel } from "../../utils/cardStyles";
import { formatDate } from "../../utils/formatters";
import SectionCard from "./SectionCard";
import {
  AttendanceCardTile,
  IssuedCardTile,
} from "./AttendanceCardTile";
import { text } from "../../theme/tokens";

const CARD_ORDER = [
  { color: "Green", value: 1, rule: "Arrival before 8:00 AM" },
  { color: "Blue", value: 2, rule: "Arrival 8:00 to 9:00 AM" },
  { color: "Black", value: 3, rule: "Arrival after 9:00 AM" },
  { color: "Yellow", value: 4, rule: "Recorded by HR" },
];

/**
 * The signed-in user's own attendance cards, drawn as the coloured cards they
 * are, with the settle action. Shared by the Member, Finance, HR, Admin and
 * Team Leader screens so the section looks and behaves the same everywhere.
 */
export default function MyAttendanceCards({ sx = {} }) {
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [settleOpen, setSettleOpen] = useState(false);
  const [settling, setSettling] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);

      try {
        setCards(await cardService.getMyCards());
        setError("");
      } catch (cardsError) {
        setCards([]);
        setError(cardsError.message || "Failed to load your attendance cards.");
      } finally {
        setLoading(false);
      }
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  const handleSettle = async () => {
    setSettling(true);

    try {
      const response = await cardService.settleMyCards();

      setSettleOpen(false);
      setMessage(
        response?.Message ||
          response?.message ||
          (typeof response === "string" && response
            ? response
            : "Your attendance cards were settled.")
      );
      setCards(await cardService.getMyCards());
    } catch (settleError) {
      setSettleOpen(false);
      setMessage(settleError.message || "Failed to settle your cards.");
    } finally {
      setSettling(false);
    }
  };

  const counts = useMemo(() => {
    return CARD_ORDER.reduce((accumulator, entry) => {
      accumulator[entry.value] = cards.filter(
        (card) => Number(card.color) === entry.value
      ).length;

      return accumulator;
    }, {});
  }, [cards]);

  const tiles = CARD_ORDER.filter(
    (entry) => entry.value !== 4 || counts[4] > 0
  ).map((entry) => ({
    color: entry.color,
    count: counts[entry.value] || 0,
    caption:
      entry.value === 2
        ? "Offset 1:1 by Green"
        : entry.value === 3
          ? "Never offset"
          : entry.rule,
  }));

  return (
    <SectionCard
      title="My attendance cards"
      subtitle="Green and blue cards settle against each other, one for one."
      sx={sx}
      action={
        <Button
          variant="outlined"
          size="small"
          disabled={loading || cards.length === 0}
          onClick={() => setSettleOpen(true)}
        >
          Settle my cards
        </Button>
      }
    >
      {message && (
        <Alert severity="info" onClose={() => setMessage("")} sx={{ mb: 2 }}>
          {message}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ py: 3, display: "flex", justifyContent: "center" }}>
          <CircularProgress size={24} />
        </Box>
      ) : error ? (
        <Alert severity="error">{error}</Alert>
      ) : cards.length === 0 ? (
        <Box sx={{ py: 2 }}>
          <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
            No active cards
          </Typography>

          <Typography sx={{ fontSize: 13, mt: 0.5 }} color="text.secondary">
            You have no attendance cards on your record right now.
          </Typography>
        </Box>
      ) : (
        <>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "repeat(2, minmax(0, 1fr))",
                md: `repeat(${tiles.length}, minmax(0, 1fr))`,
              },
              gap: 1.5,
              mb: 2.5,
            }}
          >
            {tiles.map((tile) => (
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
              color: text.secondary,
              mb: 1,
            }}
          >
            Cards on your record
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
            {cards.map((card, index) => {
              return (
                <IssuedCardTile
                  key={`${card.issuedAt}-${index}`}
                  color={card.color}
                  source={card.source || "Attendance"}
                  issuedAt={formatDate(card.issuedAt, "No date")}
                  status={getCardStatusLabel(card.status)}
                  sx={{ minHeight: 92 }}
                />
              );
            })}
          </Box>

          <Box sx={{ mt: 2, display: "flex", alignItems: "center", gap: 1 }}>
            <CardGiftcard sx={{ fontSize: 16, color: text.muted }} />

            <Typography sx={{ fontSize: 12 }} color="text.secondary">
              A blue card is offset by one green card. Black cards are never
              offset and reach a fine at the company threshold.
            </Typography>
          </Box>
        </>
      )}

      <Dialog open={settleOpen} onClose={() => setSettleOpen(false)}>
        <DialogTitle>Settle your cards?</DialogTitle>

        <DialogContent>
          <Typography sx={{ fontSize: 14 }} color="text.secondary">
            Green and blue cards settle against each other, one for one. Any
            green or blue card left over stays active, and black and yellow
            cards are not affected. No fine is paid or cancelled.
          </Typography>
        </DialogContent>

        <DialogActions>
          <Button variant="outlined" onClick={() => setSettleOpen(false)}>
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleSettle}
            disabled={settling}
          >
            {settling ? "Settling..." : "Settle"}
          </Button>
        </DialogActions>
      </Dialog>
    </SectionCard>
  );
}
