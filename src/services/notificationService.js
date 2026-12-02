import apiRequest from "./api";

const NOTIFICATION_ENDPOINTS = {
  admin: "/Admin",
  hr: "/HR",
  finance: "/Finance",
};

const getEndpoint = (role) => {
  const endpoint = NOTIFICATION_ENDPOINTS[role?.toLowerCase()];
  return endpoint || null;
};

export const getAllNotifications = async (role) => {
  const endpoint = getEndpoint(role);

  if (!endpoint) return [];

  return apiRequest(`${endpoint}/GetAllNotification`, {
    method: "GET",
  });
};

export const markNotificationAsRead = async (role, id) => {
  const endpoint = getEndpoint(role);

  if (!endpoint) {
    throw new Error("Notifications are not supported for this role.");
  }

  return apiRequest(`${endpoint}/GetNotificationById/${id}`, {
    method: "GET",
  });
};

export const NOTIFICATIONS_UPDATED_EVENT = "notificationsUpdated";

export const notifyNotificationsUpdated = () => {
  window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT));
};