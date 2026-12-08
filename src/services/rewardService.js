import apiRequest from "./api";
import { buildQueryString, unwrapPayload } from "./apiHelpers";

const REWARD_ENDPOINT = "/Reward";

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
    unwrapPayload(
      await apiRequest(`${REWARD_ENDPOINT}/evaluate/${employeeId}`, {
        method: "POST",
      })
    ),

  evaluateAll: async () =>
    unwrapPayload(
      await apiRequest(`${REWARD_ENDPOINT}/evaluate-all`, { method: "POST" })
    ),

  getMine: async (isIncludedInPayroll) =>
    unwrapPayload(
      await apiRequest(
        `${REWARD_ENDPOINT}/my-rewards${buildQueryString({ isIncludedInPayroll })}`,
        { method: "GET" }
      )
    ),

  getMySummary: async () =>
    unwrapPayload(await apiRequest(`${REWARD_ENDPOINT}/summary`, { method: "GET" })),

  getLeaderboard: async (top = 10) =>
    unwrapPayload(
      await apiRequest(`${REWARD_ENDPOINT}/leaderboard${buildQueryString({ top })}`, {
        method: "GET",
      })
    ),

  getAll: async ({ employeeId, isIncludedInPayroll } = {}) =>
    unwrapPayload(
      await apiRequest(
        `${REWARD_ENDPOINT}/all${buildQueryString({
          employeeId,
          isIncludedInPayroll,
        })}`,
        { method: "GET" }
      )
    ),

  getById: async (id) =>
    unwrapPayload(
      await apiRequest(`${REWARD_ENDPOINT}/${id}`, { method: "GET" })
    ),
};

export default rewardService;
