
export const USER_ROLES = {
  MEMBER: "member",
  TEAM_LEADER: "team-leader",
  HR: "hr",
  ADMIN: "admin",
  FINANCE: "finance",
};

export const navigationConfig = {
  [USER_ROLES.MEMBER]: [
    { label: "Dashboard", path: "/dashboard" },
    { label: "My Attendance", path: "/attendance" },
    { label: "My Overtime", path: "/overtime" },
    { label: "My Payslip", path: "/payslip" },
    { label: "Fines & Rewards", path: "/fines-rewards" },
    { label: "Projects & Tasks", path: "/projects" },
    { label: "My Profile", path: "/profile" },
    { label: "Settings", path: "/member-settings" },
    { label: "Notifications", path: "/notifications" },
  ],

  [USER_ROLES.TEAM_LEADER]: [
    { label: "Dashboard", path: "/dashboard" },
    { label: "Projects", path: "/projects" },
    { label: "Tasks", path: "/tasks" },
    { label: "Performance", path: "/performance" },
    { label: "Teams", path: "/teams" },
    { label: "Sprints", path: "/sprints" },
    { label: "Overtime", path: "/overtime" },
    { label: "My Attendance", path: "/attendance" },
    { label: "Reports", path: "/reports" },
    { label: "My Profile", path: "/profile" },
    { label: "Notifications", path: "/notifications" },
  ],

  [USER_ROLES.HR]: [
    { label: "Dashboard", path: "/dashboard" },
    { label: "Employees", path: "/employees" },
    { label: "Attendance", path: "/attendance" },
    { label: "Overtime", path: "/overtime" },
    { label: "Payroll", path: "/payroll" },
    { label: "Leaves", path: "/leaves" },
    { label: "Fines & Rewards", path: "/fines-rewards" },
    { label: "Reports", path: "/reports" },
    { label: "My Profile", path: "/profile" },
    { label: "Notifications", path: "/notifications" },
  ],

  [USER_ROLES.ADMIN]: [
    { label: "Dashboard", path: "/dashboard" },
    { label: "Users", path: "/users" },
    { label: "Attendance", path: "/attendance" },
    { label: "Disciplinary", path: "/disciplinary" },
    { label: "Roles & Permissions", path: "/roles" },
    { label: "Projects Overview", path: "/projects" },
    { label: "Company Analytics", path: "/analytics" },
    { label: "Company Settings", path: "/settings" },
    { label: "Audit Logs", path: "/audit-logs" },
    { label: "My Profile", path: "/profile" },
    { label: "Notifications", path: "/notifications" },
  ],

  [USER_ROLES.FINANCE]: [
    { label: "Dashboard", path: "/dashboard" },
    { label: "My Attendance", path: "/attendance" },
    { label: "Salaries", path: "/salaries" },
    { label: "Payroll", path: "/payroll" },
    { label: "Overtime", path: "/overtime" },
    { label: "Fines & Rewards", path: "/fines-rewards" },
    { label: "My Profile", path: "/profile" },
    { label: "Notifications", path: "/notifications" },
  ],
};

export const getNavigationByRole = (role) => {
  return navigationConfig[role] || [];
};
