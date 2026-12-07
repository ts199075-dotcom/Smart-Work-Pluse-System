import apiRequest from "./api";

const REWARD_ENDPOINT = "/Reward";

// Every reward endpoint answers { message, data }; unwrap the payload so the
// screens deal with one shape.
const unwrap = (response) => {
  if (response && typeof response === "object" && "data" in response) {
    return response.data;
  }

  return response;
};

const buildQuery = (params = {}) => {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;

    searchParams.set(key, String(value));
  });

  const query = searchParams.toString();

  return query ? `?${query}` : "";
};

// RewardController.cs:
//   POST /api/Reward/evaluate/{employeeId}   Admin, HR, Finance
//   POST /api/Reward/evaluate-all            Admin, HR, Finance
//   GET  /api/Reward/my-rewards?isIncludedInPayroll   signed in
//   GET  /api/Reward/summary                 signed in (own rewards)
//   GET  /api/Reward/leaderboard?top         signed in
//   GET  /api/Reward/all?employeeId&isIncludedInPayroll  Admin, Finance
//   GET  /api/Reward/{id}                    owner, Admin, Finance
const rewardService = {
  evaluateEmployee: async (employeeId) =>
    unwrap(
      await apiRequest(`${REWARD_ENDPOINT}/evaluate/${employeeId}`, {
        method: "POST",
      })
    ),

  evaluateAll: async () =>
    unwrap(
      await apiRequest(`${REWARD_ENDPOINT}/evaluate-all`, { method: "POST" })
    ),

  getMine: async (isIncludedInPayroll) =>
    unwrap(
      await apiRequest(
        `${REWARD_ENDPOINT}/my-rewards${buildQuery({ isIncludedInPayroll })}`,
        { method: "GET" }
      )
    ),

  getMySummary: async () =>
    unwrap(await apiRequest(`${REWARD_ENDPOINT}/summary`, { method: "GET" })),

  getLeaderboard: async (top = 10) =>
    unwrap(
      await apiRequest(`${REWARD_ENDPOINT}/leaderboard${buildQuery({ top })}`, {
        method: "GET",
      })
    ),

  getAll: async ({ employeeId, isIncludedInPayroll } = {}) =>
    unwrap(
      await apiRequest(
        `${REWARD_ENDPOINT}/all${buildQuery({
          employeeId,
          isIncludedInPayroll,
        })}`,
        { method: "GET" }
      )
    ),

  getById: async (id) =>
    unwrap(
      await apiRequest(`${REWARD_ENDPOINT}/${id}`, { method: "GET" })
    ),
};

export default rewardService;
