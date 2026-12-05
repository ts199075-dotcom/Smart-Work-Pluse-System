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

// The backend only exposes notifications for the Admin, HR and Finance roles.
// Member and Team Leader tokens get no endpoint, so callers must show an
// honest "not available yet" state instead of an empty list.
export const supportsNotifications = (role) => Boolean(getEndpoint(role));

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
    // Nothing to mark: this role has no notifications endpoint.
    return null;
  }

  return apiRequest(`${endpoint}/GetNotificationById/${id}`, {
    method: "GET",
  });
};

export const NOTIFICATIONS_UPDATED_EVENT = "notificationsUpdated";

export const notifyNotificationsUpdated = () => {
  window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT));
};