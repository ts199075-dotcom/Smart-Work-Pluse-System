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

  // POST answers 200 with an empty body.
  create: (settings) =>
    apiRequest(SETTINGS_ENDPOINT, {
      method: "POST",
      body: JSON.stringify(settings),
    }),

  // PUT answers 204 with no body.
  update: (id, settings) =>
    apiRequest(`${SETTINGS_ENDPOINT}/${id}`, {
      method: "PUT",
      body: JSON.stringify(settings),
    }),

  // DELETE answers 204 with no body.
  remove: (id) =>
    apiRequest(`${SETTINGS_ENDPOINT}/${id}`, { method: "DELETE" }),
};

export default companySettingService;
