import apiRequest from "./api";

const FINANCE_ENDPOINT = "/Finance";

const buildQueryString = (params) => {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) return;

    const normalizedValue = String(value).trim();

    if (!normalizedValue) return;

    searchParams.set(key, normalizedValue);
  });

  const query = searchParams.toString();

  return query ? `?${query}` : "";
};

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

  // Marks the unpaid fines of one user as paid. The fines list does not return
  // the user id, so this is called with an id typed in by the Finance user.
  payFine: (userId) => {
    return apiRequest(`${FINANCE_ENDPOINT}/PaidFine/${userId}`, {
      method: "PUT",
    });
  },
};

export default financeService;
