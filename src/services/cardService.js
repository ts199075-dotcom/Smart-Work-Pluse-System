import apiRequest from "./api";

// Endpoints any logged-in user can call for their own attendance cards.
// GetAllCards answers 404 "No cards found for this user." when the member has
// none, which is an empty list, not a failure.
const CARD_ENDPOINT = "/Card";

const isEmptyAnswer = (message) =>
  /^No .+ found/i.test(message || "");

const cardService = {
  // The member's own active cards:
  // [{ applicationUserId, color, source, status, issuedAt }]
  // color: 1 Green, 2 Blue, 3 Black, 4 Yellow. status: 1 Active, 2 Cancelled,
  // 3 Settled. The payload carries no card id, so GetCardById/{id} cannot be
  // called from this list.
  getMyCards: async () => {
    try {
      const response = await apiRequest(`${CARD_ENDPOINT}/GetAllCards`, {
        method: "GET",
      });

      return Array.isArray(response) ? response : [];
    } catch (error) {
      if (isEmptyAnswer(error?.message)) return [];

      throw error;
    }
  },

  // Settles every active card the member owns. No id needed.
  settleMyCards: () =>
    apiRequest(`${CARD_ENDPOINT}/settle`, { method: "PUT" }),

  // Cancels one card by id. Allowed for the Admin and HR roles on the backend.
  cancelCard: (cardId) =>
    apiRequest(`${CARD_ENDPOINT}/cancel/${cardId}`, { method: "PUT" }),
};

export default cardService;
