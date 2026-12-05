import { getStatusLabel } from "../../utils/attendance";

// The admin pages were built on local sample data. The backend answers with
// its own shapes and its own vocabulary, so everything that comes back is
// translated here into the shapes those pages already render.

const toDateOnly = (value) => {
  if (!value) return "";

  const text = String(value);

  return text.length >= 10 ? text.slice(0, 10) : text;
};

const toTimeLabel = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Backend: Employee, Manager, HR, Finance, Admin. The app: member,
// team-leader, hr, finance, admin.
export const ROLE_TO_APP = {
  Employee: "member",
  Manager: "team-leader",
  HR: "hr",
  Finance: "finance",
  Admin: "admin",
};

export const ROLE_TO_BACKEND = {
  member: "Employee",
  "team-leader": "Manager",
  hr: "HR",
  finance: "Finance",
  admin: "Admin",
};

const PROJECT_STATUS_LABELS = {
  NotStarted: "To Do",
  InProgress: "In Progress",
  Completed: "Completed",
  OnHold: "On Hold",
  Cancelled: "Cancelled",
};

const TASK_STATUS_LABELS = {
  ToDo: "To Do",
  InProgress: "In Progress",
  Done: "Completed",
};

export const mapMember = (member) => ({
  id: member.id,
  name: member.fullName || "Unnamed user",
  fullName: member.fullName || "Unnamed user",
  email: member.email || "",
  phone: member.phone || "",
  position: "",
  department: member.department || "",
  status: member.isActive ? "Active" : "Inactive",
  isActive: Boolean(member.isActive),
  joinDate: "",
  role: ROLE_TO_APP[member.role] || "member",
  backendRole: member.role || "",
  managerName: member.managerName || "",
  basicSalary: Number(member.basicSalary || 0),
});

export const mapProject = (project) => ({
  id: project.id,
  name: project.name || "Untitled project",
  description: "",
  leaderId: null,
  leaderName: project.leaderName || "Not assigned",
  status: PROJECT_STATUS_LABELS[project.status] || project.status || "",
  startDate: toDateOnly(project.startDate),
  endDate: toDateOnly(project.expectedEndDate),
  membersIds: [],
  // The endpoint does not return project members yet.
  memberCount: null,
  tasks: (project.projectTasks || []).map((task, index) => ({
    id: `${project.id}-${index}`,
    title: task.title || "Untitled task",
    status: TASK_STATUS_LABELS[task.status] || task.status || "",
    assignedTo: task.assignedName || "Unassigned",
    assignedName: task.assignedName || "Unassigned",
    percentComplete: Number(task.percentComplete || 0),
    notes: task.notes || "",
    dueDate: toDateOnly(task.dueDate),
  })),
});

// Backend: Present, Late, Absent, Leave. The analytics page expects the
// lowercase form and the attendance page prints its own labels.
export const mapAttendanceRecord = (record) => {
  // AttendanceStatus arrives as the numeric StatusRecord field. The backend
  // declares it but never assigns it yet, so an unset row reads as
  // "Not reported" instead of a blank chip.
  const statusLabel = getStatusLabel(
    record.statusRecord ?? record.StatusRecord ?? record.status
  );

  return {
  id: record.id,
  employeeId: record.username || "",
  username: record.username || "Unknown employee",
  date: toDateOnly(record.date),
  status: String(statusLabel).toLowerCase(),
  statusLabel,
  checkIn: toTimeLabel(record.checkInTime),
  checkOut: toTimeLabel(record.checkOutTime),
  checkInTime: record.checkInTime || null,
  checkOutTime: record.checkOutTime || null,
  isLeaveDay: Boolean(record.isLeaveDay),
  };
};
