import apiRequest from "./api";

const ADMIN_ENDPOINT = "/Admin";
const PROJECT_ENDPOINT = "/Project";

const buildQueryString = (params) => {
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

// The Admin endpoints answer in two shapes: a bare array (notifications,
// members) or { message, data }. Everything here returns the payload itself.
const unwrap = (response) => {
  if (response === null || response === undefined) return null;

  if (Array.isArray(response)) return response;

  if (typeof response === "object" && "data" in response) {
    return response.data;
  }

  return response;
};

// Most Admin list endpoints answer 404 when there is nothing to show, and the
// message they send is their only marker. A 404 with an empty body means the
// route itself is wrong, so it is not treated as an empty list.
const isEmptyAnswer = (message) =>
  /^No .+ found\.$/i.test(message || "");

const requestAdmin = async (path, options, { emptyOn404 = false } = {}) => {
  try {
    const response = await apiRequest(`${ADMIN_ENDPOINT}${path}`, options);

    return unwrap(response);
  } catch (error) {
    if (isEmptyAnswer(error?.message)) {
      return [];
    }

    // ShowAllMembers answers 404 with a plain string body, so the shared
    // client can only report the status. An empty member list is a real
    // answer there, not a failure.
    if (emptyOn404 && error?.status === 404) {
      return [];
    }

    throw error;
  }
};

const adminService = {
  // Notifications: a bare array, newest first.
  getNotifications: () =>
    requestAdmin("/GetAllNotification", { method: "GET" }),

  // Also marks the notification as read on the server.
  getNotificationById: (id) =>
    requestAdmin(`/GetNotificationById/${id}`, { method: "GET" }),

  // Members: bare array of
  // { id, fullName, phone, email, basicSalary, department, isActive,
  //   gavernate, city, gender, imageUrl, managerName, role }
  getMembers: async ({ fullName, role, isActive } = {}) => {
    const query = buildQueryString({ FullName: fullName, Role: role, isActive });

    // The directory is served by whichever controller is deployed: the
    // Directory controller (Admin, HR and Finance), then HR's members action
    // (Admin and HR), and last the Admin controller's ShowAllMembers, which
    // only Admin can read. A bare 404 means the route is not registered, so
    // the next one is tried; "No ... found." is an empty directory.
    const DIRECTORY_PATHS = ["/Directory/members", "/HR/members"];

    for (let index = 0; index < DIRECTORY_PATHS.length; index += 1) {
      try {
        const response = await apiRequest(`${DIRECTORY_PATHS[index]}${query}`, {
          method: "GET",
        });

        return unwrap(response);
      } catch (directoryError) {
        if (isEmptyAnswer(directoryError?.message)) return [];

        if (directoryError?.status !== 404) throw directoryError;
      }
    }

    return requestAdmin(`/ShowAllMembers${query}`, { method: "GET" }, {
      emptyOn404: true,
    });
  },

  // Only users whose role is HR or Finance can be given a basic salary here.
  setBasicSalary: (userId, basicSalary) => {
    const query = buildQueryString({ userId, basicSalary });

    return requestAdmin(`/AddBasicSalaryToHRANDFinance${query}`, {
      method: "PUT",
    });
  },

  lockUnlockUser: (userId) =>
    requestAdmin(`/LockUnlock/${userId}`, { method: "PUT" }),

  // Projects: { message, data: [{ id, name, leaderName, status, startDate,
  // expectedEndDate, projectTasks: [{ title, status, assignedName,
  // percentComplete, notes, dueDate }] }] }
  getProjects: ({ projectName, projectManagerName, status } = {}) => {
    const query = buildQueryString({
      ProjectName: projectName,
      ProjectManagerName: projectManagerName,
      Status: status,
    });

    return requestAdmin(`/ShowAllProjects${query}`, { method: "GET" });
  },

  // The list endpoint does not include tasks, so every project is read again
  // through the details endpoint and its projectTasks are merged in.
  getProjectsWithTasks: async (filters = {}) => {
    const list = await adminService.getProjects(filters);
    const projects = Array.isArray(list) ? list : [];

    const details = await Promise.allSettled(
      projects.map((project) => adminService.getProjectDetails(project.id))
    );

    return projects.map((project, index) => {
      const result = details[index];
      const tasks =
        result.status === "fulfilled" ? result.value?.projectTasks : null;

      return { ...project, projectTasks: Array.isArray(tasks) ? tasks : [] };
    });
  },

  // { id, name, leaderId, leaderName, status, startDate, expectedEndDate,
  //   totalTasks, completedTasks }
  getProjectDetails: (projectId) =>
    requestAdmin(`/ShowProjectWithDetails/${projectId}`, { method: "GET" }),

  // Attendance records: { id, username, date, checkInTime, checkOutTime,
  // status, isLeaveDay, isDeleted, cards: [] }
  getAttendanceRecords: ({ username, date, isLeaveDay } = {}) => {
    const query = buildQueryString({ username, date, isLeaveDay });

    return requestAdmin(`/ShowAllAttendanceRecords${query}`, { method: "GET" });
  },

  getAttendanceRecordById: (id) =>
    requestAdmin(`/ShowAttendanceRecordById/${id}`, { method: "GET" }),

  deleteAttendanceRecord: (id) =>
    requestAdmin(`/DeleteAttendanceRecord/${id}`, { method: "DELETE" }),

  // Cards: { id, userName, color, source, status, issuedAt }
  getCards: ({ username, color, status, date } = {}) => {
    const query = buildQueryString({ username, color, status, date });

    return requestAdmin(`/ShowAllCards${query}`, { method: "GET" });
  },

  getCardById: (id) => requestAdmin(`/ShowCardById/${id}`, { method: "GET" }),

  // Fines: { id, userFullName, type, amount, blocksCheckIn, status, method,
  // issuedAt, dueDate, paidAt }. The Finance endpoint answers [] when empty,
  // this one answers 404.
  getFines: ({ username, type, status, date } = {}) => {
    const query = buildQueryString({ username, type, status, date });

    return requestAdmin(`/ShowAllFines${query}`, { method: "GET" });
  },

  getFineById: (id) =>
    requestAdmin(`/ShowFineById/${id}`, { method: "GET" }),

  // Projects are written through the Project controller, which also allows
  // the Admin role. The leader has to be an active user with the Manager role.
  createProject: (project) =>
    apiRequest(PROJECT_ENDPOINT, {
      method: "POST",
      body: JSON.stringify(project),
    }),

  updateProjectStatus: (projectId, status) =>
    apiRequest(`${PROJECT_ENDPOINT}/${projectId}/status`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    }),

  deleteProject: (projectId) =>
    apiRequest(`${PROJECT_ENDPOINT}/${projectId}`, { method: "DELETE" }),
};

export default adminService;
