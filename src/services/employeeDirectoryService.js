import apiRequest from "./api";

// The company member directory. Three controllers can serve it, and they are
// tried in this order: /api/Directory/members (Admin, HR and Finance),
// /api/HR/members (Admin and HR), then the Admin controller's
// /api/Admin/ShowAllMembers, which only Admin can read. A route that is not
// registered answers a bare 404, which is the only reason to move to the next.
//
// Three answers have to stay distinguishable, so this returns them as data
// instead of collapsing them into an empty array:
//   employees  the rows the backend returned
//   forbidden  the role is not allowed to read the list (403)
//   error      anything else that failed
// A 404 carrying the backend's "No ... found." body is a real empty list, not a
// failure and not a missing route.
export const listEmployees = async ({ fullName, role, isActive } = {}) => {
  const params = new URLSearchParams();

  if (fullName) params.set("FullName", fullName);
  if (role) params.set("Role", role);
  if (isActive !== undefined && isActive !== null) {
    params.set("isActive", String(isActive));
  }

  const query = params.toString();

  const queryString = query ? `?${query}` : "";

  // The company directory is served by whichever controller is deployed:
  // /api/Directory/members (Admin, HR and Finance), then /api/HR/members
  // (Admin and HR), and last the Admin controller's ShowAllMembers, which only
  // Admin can read. The next route is only tried after a bare 404, which is
  // what a route that is not registered answers.
  const DIRECTORY_PATHS = [
    "/Directory/members",
    "/HR/members",
    "/Admin/ShowAllMembers",
  ];

  const readDirectory = async () => {
    for (let index = 0; index < DIRECTORY_PATHS.length; index += 1) {
      const path = DIRECTORY_PATHS[index];

      try {
        return await apiRequest(`${path}${queryString}`, { method: "GET" });
      } catch (directoryError) {
        // An empty directory answers 404 with "No ... found.", which is a real
        // empty list rather than a route that is not there yet.
        if (/^No .+ found\.$/i.test(directoryError?.message || "")) return null;

        const isLastPath = index === DIRECTORY_PATHS.length - 1;

        if (isLastPath || directoryError?.status !== 404) throw directoryError;
      }
    }

    return null;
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
