import apiRequest from "./api";
import { buildQueryString } from "./apiHelpers";

const FINANCE_ENDPOINT = "/Finance";

const financeService = {
  updateBasicSalary: (userId, basicSalary) => {
    const params = new URLSearchParams({
      userId,
      basicSalary: String(basicSalary),
    });

    return apiRequest(`/Finance/AddBasicSalaryToUser?${params.toString()}`);
  },

  getFines: ({ username, type, status, date } = {}) => {
    const query = buildQueryString({ username, type, status, date });

    return apiRequest(`${FINANCE_ENDPOINT}/ShowAllFines${query}`, {
      method: "GET",
    });
  },

  getFineById: (id) => {
    return apiRequest(`${FINANCE_ENDPOINT}/ShowFineById/${id}`, {
      method: "GET",
    });
  },
};

export default financeService;
