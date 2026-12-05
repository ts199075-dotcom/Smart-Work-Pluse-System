import apiRequest from "./api";

// Company settings CRUD, Admin only. Time fields are .NET TimeSpan values
// serialized as "hh:mm:ss". The list endpoint returns the full setting
// records, including their ids.
const SETTINGS_ENDPOINT = "/CompanySetting";

// "08:00" from a time input becomes "08:00:00" for TimeSpan.
export const toTimeSpan = (value) => {
  if (!value) return "00:00:00";

  return value.length === 5 ? `${value}:00` : value;
};

// "08:00:00" from the backend becomes "08:00" for a time input.
export const fromTimeSpan = (value) => {
  if (!value) return "";

  return String(value).slice(0, 5);
};

const companySettingService = {
  getAll: () => apiRequest(SETTINGS_ENDPOINT, { method: "GET" }),

  getById: (id) =>
    apiRequest(`${SETTINGS_ENDPOINT}/${id}`, { method: "GET" }),

  create: (settings) =>
    apiRequest(SETTINGS_ENDPOINT, {
      method: "POST",
      body: JSON.stringify(settings),
    }),

  update: (id, settings) =>
    apiRequest(`${SETTINGS_ENDPOINT}/${id}`, {
      method: "PUT",
      body: JSON.stringify(settings),
    }),

  remove: (id) =>
    apiRequest(`${SETTINGS_ENDPOINT}/${id}`, { method: "DELETE" }),
};

export default companySettingService;
