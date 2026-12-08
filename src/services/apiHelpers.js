export const buildQueryString = (params) => {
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

// Endpoints answer either a bare array or { message, data }. Callers deal with
// the payload itself.
export const unwrapPayload = (response) => {
  if (response === null || response === undefined) return null;

  if (Array.isArray(response)) return response;

  if (typeof response === "object" && "data" in response) {
    return response.data;
  }

  return response;
};

// A list endpoint with nothing to show answers 404 with "No <thing> found.",
// which is an empty list rather than a failure.
export const isEmptyListAnswer = (message) =>
  /^No .+ found/i.test(message || "");
