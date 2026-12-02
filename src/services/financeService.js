import apiRequest from "./api";

const financeService = {
  updateBasicSalary: (userId, basicSalary) => {
    const params = new URLSearchParams({
      userId,
      basicSalary: String(basicSalary),
    });

    return apiRequest(`/Finance/AddBasicSalaryToUser?${params.toString()}`);
  },
};

export default financeService;