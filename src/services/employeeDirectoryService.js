import apiRequest from "./api";

// GET /api/Admin/ShowAllMembers. The Admin controller owns the member list and
// is the one place a member directory comes from; HR and Finance are allowed on
// the same action once the backend lists them in its authorize roles.
//
// Three answers have to stay distinguishable, so this returns them as data
// instead of collapsing them into an empty array:
//   employees  the rows the backend returned
//   forbidden  the role is not allowed to read the list (403)
//   error      anything else that failed
// A 404 here is the backend's "No users found." answer, which is a real empty
// list and not a failure.
export const listEmployees = async ({ fullName, role, isActive } = {}) => {
  const params = new URLSearchParams();

  if (fullName) params.set("FullName", fullName);
  if (role) params.set("Role", role);
  if (isActive !== undefined && isActive !== null) {
    params.set("isActive", String(isActive));
  }

  const query = params.toString();

  const queryString = query ? `?${query}` : "";

  // GET /api/Directory/members is the company directory open to Admin, HR and
  // Finance. Until that controller is deployed the request 404s, so fall back
  // to the Admin controller's ShowAllMembers, which only Admin can read.
  const readDirectory = async () => {
    try {
      return await apiRequest(`/Directory/members${queryString}`, {
        method: "GET",
      });
    } catch (directoryError) {
      // An empty directory answers 404 with "No ... found.", which is a real
      // empty list rather than a route that is not there yet.
      if (/^No .+ found\.$/i.test(directoryError?.message || "")) return null;

      if (directoryError?.status !== 404) throw directoryError;

      return apiRequest(`/Admin/ShowAllMembers${queryString}`, {
        method: "GET",
      });
    }
  };

  try {
    const response = await readDirectory();

    return {
      employees: Array.isArray(response) ? response : [],
      forbidden: false,
      error: "",
    };
  } catch (requestError) {
    if (requestError?.status === 404) {
      return { employees: [], forbidden: false, error: "" };
    }

    if (requestError?.status === 403) {
      return { employees: [], forbidden: true, error: "" };
    }

    return {
      employees: [],
      forbidden: false,
      error: requestError?.message || "Failed to load employees.",
    };
  }
};

export default { listEmployees };
