import apiRequest from "./api";

// Company settings CRUD, Admin only. Time fields are .NET TimeSpan values
// serialized as "hh:mm:ss". The list endpoint returns the full setting
// records, including their ids.
const SETTINGS_ENDPOINT = "/CompanySetting";

export const toTimeSpan = (value) => {
  if (!value) return "00:00:00";

  return value.length === 5 ? `${value}:00` : value;
};

export const fromTimeSpan = (value) => {
  if (!value) return "";

  return String(value).slice(0, 5);
};

const companySettingService = {
  // GET answers 404 with an empty body when the table has no rows, which is an
  // empty list here, not a failure.
  getAll: async () => {
    try {
      const response = await apiRequest(SETTINGS_ENDPOINT, { method: "GET" });

      if (Array.isArray(response)) return response;

      return response ? [response] : [];
    } catch (error) {
      if (error?.status === 404) return [];

      throw error;
    }
  },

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
