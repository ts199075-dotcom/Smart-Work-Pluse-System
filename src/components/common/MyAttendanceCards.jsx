import { useEffect, useState } from "react";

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
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import { CardGiftcard } from "@mui/icons-material";

import cardService from "../../services/cardService";
import { getCardColor, getCardStatusLabel } from "../../utils/cardStyles";
import { formatDate } from "../../utils/formatters";

const panelStyle = {
  border: "1px solid #E8EDF5",
  borderRadius: 3,
};

/**
 * The signed-in user's own attendance cards, with the settle action.
 * Shared by the Member, Finance, HR, Admin and Team Leader screens so the
 * section looks and behaves the same everywhere.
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

  return (
    <Paper elevation={0} sx={{ ...panelStyle, p: 2.25, ...sx }}>
      <Stack
        direction="row"
        sx={{
          alignItems: "center",
          justifyContent: "space-between",
          mb: 2,
        }}
        spacing={2}
      >
        <Stack direction="row" sx={{ alignItems: "center" }} spacing={1}>
          <CardGiftcard fontSize="small" color="primary" />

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
          disabled={loading || cards.length === 0}
          onClick={() => setSettleOpen(true)}
          sx={{ borderRadius: 2, textTransform: "none" }}
        >
          Settle my cards
        </Button>
      </Stack>

      {message && (
        <Alert
          severity="info"
          onClose={() => setMessage("")}
          sx={{ mb: 2, borderRadius: 2 }}
        >
          {message}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ py: 3, display: "flex", justifyContent: "center" }}>
          <CircularProgress size={24} />
        </Box>
      ) : error ? (
        <Alert severity="error" sx={{ borderRadius: 2 }}>
          {error}
        </Alert>
      ) : cards.length === 0 ? (
        <Typography sx={{ fontSize: 12 }} color="text.secondary">
          You have no attendance cards on record.
        </Typography>
      ) : (
        <Stack spacing={1}>
          {cards.map((card, index) => {
            const color = getCardColor(card.color);

            return (
              <Stack
                key={`${card.issuedAt}-${index}`}
                direction={{ xs: "column", sm: "row" }}
                spacing={1}
                sx={{
                  p: 1.5,
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: 2,
                  alignItems: { xs: "flex-start", sm: "center" },
                  justifyContent: "space-between",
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

                <Typography sx={{ fontSize: 12 }} color="text.secondary">
                  {card.source || "Attendance"}
                </Typography>

                <Typography sx={{ fontSize: 12 }}>
                  {formatDate(card.issuedAt, "—")}
                </Typography>

                <Typography sx={{ fontSize: 12, fontWeight: 600 }}>
                  {getCardStatusLabel(card.status)}
                </Typography>
              </Stack>
            );
          })}
        </Stack>
      )}

      <Dialog open={settleOpen} onClose={() => setSettleOpen(false)}>
        <DialogTitle>Settle your cards?</DialogTitle>

        <DialogContent>
          <Typography sx={{ fontSize: 13 }} color="text.secondary">
            Green and blue cards settle against each other, one for one. Any
            green or blue card left over stays active, and black and yellow
            cards are not affected. No fine is paid or cancelled.
          </Typography>
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setSettleOpen(false)}>Cancel</Button>

          <Button
            variant="contained"
            onClick={handleSettle}
            disabled={settling}
            sx={{ textTransform: "none" }}
          >
            {settling ? "Settling..." : "Settle"}
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}
