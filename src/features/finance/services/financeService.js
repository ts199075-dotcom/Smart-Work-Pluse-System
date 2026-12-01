import apiRequest from "../../../services/api";

const financeService = {
  getNotifications: () =>
    apiRequest("/Finance/GetAllNotification"),

  getNotificationById: (id) =>
    apiRequest(`/Finance/GetNotificationById/${id}`),

  updateBasicSalary: (userId, basicSalary) => {
    const params = new URLSearchParams({
      userId,
      basicSalary: String(basicSalary),
    });

    return apiRequest(`/Finance/AddBasicSalaryToUser?${params.toString()}`);
  },
};

export default financeService;
