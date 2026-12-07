import apiRequest from "./api";

const PAYROLL_ENDPOINT = "/Payroll";

const buildPeriodQuery = ({ year, month } = {}) => {
  const params = new URLSearchParams();

  if (year !== undefined && year !== null && String(year).trim() !== "") {
    params.set("year", String(year));
  }

  if (month !== undefined && month !== null && String(month).trim() !== "") {
    params.set("month", String(month));
  }

  const query = params.toString();

  return query ? `?${query}` : "";
};

// PayrollController.cs - the whole payroll surface:
//   POST /api/Payroll/generate            Admin, Finance
//   GET  /api/Payroll?year&month          Admin, Finance
//   GET  /api/Payroll/my-payrolls         any signed-in employee
//   GET  /api/Payroll/{id}                owner, Admin, Finance
//   POST /api/Payroll/{id}/submit         Admin, Finance
//   POST /api/Payroll/{id}/approve        Admin, Finance
//   POST /api/Payroll/{id}/mark-paid      Admin, Finance
//   GET  /api/Payroll/summary?year&month  Admin, Finance
const payrollService = {
  generate: (year, month) =>
    apiRequest(`${PAYROLL_ENDPOINT}/generate`, {
      method: "POST",
      body: JSON.stringify({ year: Number(year), month: Number(month) }),
    }),

  getAll: (period = {}) =>
    apiRequest(`${PAYROLL_ENDPOINT}${buildPeriodQuery(period)}`, {
      method: "GET",
    }),

  getMine: () =>
    apiRequest(`${PAYROLL_ENDPOINT}/my-payrolls`, {
      method: "GET",
    }),

  getById: (id) =>
    apiRequest(`${PAYROLL_ENDPOINT}/${id}`, {
      method: "GET",
    }),

  submitForApproval: (id) =>
    apiRequest(`${PAYROLL_ENDPOINT}/${id}/submit`, {
      method: "POST",
    }),

  approve: (id) =>
    apiRequest(`${PAYROLL_ENDPOINT}/${id}/approve`, {
      method: "POST",
    }),

  markAsPaid: (id) =>
    apiRequest(`${PAYROLL_ENDPOINT}/${id}/mark-paid`, {
      method: "POST",
    }),

  getSummary: (year, month) =>
    apiRequest(
      `${PAYROLL_ENDPOINT}/summary${buildPeriodQuery({ year, month })}`,
      { method: "GET" }
    ),
};

export default payrollService;
