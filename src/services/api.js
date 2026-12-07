const API_BASE_URL = "/api";
const STORAGE_KEY = "smart_workspace_auth";

const getAuthToken = () => {
  const savedAuth =
    localStorage.getItem(STORAGE_KEY) ||
    sessionStorage.getItem(STORAGE_KEY);

  if (!savedAuth) return null;

  try {
    const { token } = JSON.parse(savedAuth);
    return token || null;
  } catch {
    return null;
  }
};

export async function apiRequest(endpoint, options = {}) {
  const token = getAuthToken();

  const isFormData = options.body instanceof FormData;

  const headers = new Headers(options.headers || {});

  if (isFormData) {
    headers.delete("Content-Type");
  } else if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  // Public endpoints (login/register) are called without a token on purpose.
  const isPublicAuthCall = /^\/UserAuth\/(login|register)/i.test(endpoint);

  if (token) {
    headers.set("Authorization", `Bearer ${token.trim()}`);
  } else if (!isPublicAuthCall) {
    console.warn("API Request: No authentication token found.");
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const responseText = await response.text();

  const parseBody = (text) => {
    if (!text) return null;

    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  };

  const data = parseBody(responseText);

  if (response.status === 401 && token && !/^\/UserAuth\/login/i.test(endpoint)) {
    // The token expired or was rejected: clear the session and go back to login.
    localStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);

    if (window.location.pathname !== "/login") {
      window.location.assign("/login");
    }

    const expiredError = new Error(
      "Your session has expired. Please sign in again."
    );
    expiredError.status = 401;
    throw expiredError;
  }

  if (!response.ok) {
    // Some backend endpoints answer errors with a plain string, not JSON.
    const plainTextError =
      data === null && typeof responseText === "string"
        ? responseText.trim().replace(/^"|"$/g, "")
        : "";
    const usablePlainText =
      plainTextError &&
      plainTextError.length <= 200 &&
      !plainTextError.startsWith("<")
        ? plainTextError
        : "";

    const validationErrors = data?.errors
      ? Object.values(data.errors).flat()
      : [];

    const errorMessage =
      validationErrors.length > 0
        ? validationErrors.join(" ")
        : data?.message ||
          data?.title ||
          usablePlainText ||
          `${options.method || "GET"} ${endpoint} failed with ${response.status}`;

    const requestError = new Error(errorMessage);
    requestError.status = response.status;
    throw requestError;
  }

  return data;
}

export default apiRequest;