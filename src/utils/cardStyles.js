// Card colours and statuses for every screen that shows attendance cards.
// CardColor on the backend: 1 Green, 2 Blue, 3 Black, 4 Yellow.
// CardStatus on the backend: 1 Active, 2 Cancelled, 3 Settled.

export const CARD_COLORS = {
  1: { label: "Green", color: "#15803D", bg: "#DCFCE7" },
  2: { label: "Blue", color: "#1D4ED8", bg: "#DBEAFE" },
  3: { label: "Black", color: "#0F172A", bg: "#E2E8F0" },
  4: { label: "Yellow", color: "#B45309", bg: "#FEF3C7" },
};

export const CARD_STATUSES = {
  1: "Active",
  2: "Cancelled",
  3: "Settled",
};

export const getCardColor = (color) =>
  CARD_COLORS[Number(color)] || {
    label: "Unknown",
    color: "#64748B",
    bg: "#F1F5F9",
  };

export const getCardStatusLabel = (status) =>
  CARD_STATUSES[Number(status)] || "Unknown";
