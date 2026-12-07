
import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Box, CircularProgress } from "@mui/material";

import DashboardLayout from "./layouts/DashboardLayout";
import PlaceholderPage from "./components/common/PlaceholderPage";

// Authentication
import ProtectedRoute from "./guards/ProtectedRoute";
import PublicRoute from "./guards/PublicRoute";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import RoleProtectedRoute from "./guards/RoleProtectedRoute";

// Every page is loaded on demand. The shell (layout, guards, navigation) stays
// in the first bundle, so signing in is fast and each role only downloads the
// screens it can open.
const Login = lazy(() => import("./features/auth/Login"));
const Register = lazy(() => import("./features/auth/Register"));

// Shared Features
const Notifications = lazy(() => import("./features/notifications/Notifications"));

// Member Pages
const MemberDashboard = lazy(() => import("./features/member/dashboard/MemberDashboard"));
const MemberAttendance = lazy(() => import("./features/member/attendance/MemberAttendance"));
const MemberOvertime = lazy(() => import("./features/member/overtime/MemberOvertime"));
const MemberPayslip = lazy(() => import("./features/member/payroll/MemberPayslip"));
const MemberFinesRewards = lazy(() => import("./features/member/cards-fines/MemberFinesRewards"));
const MemberProjectsTasks = lazy(() => import("./features/member/tasks/MemberProjectsTasks"));
const MemberProfile = lazy(() => import("./features/member/profile/MemberProfile"));

// Team Leader Pages
const TeamLeaderDashboard = lazy(() => import("./features/team-leader/dashboard/TeamLeaderDashboard"));
const TeamLeaderProjects = lazy(() => import("./features/team-leader/projects/TeamLeaderProjects"));
const TeamLeaderProjectDetails = lazy(() => import("./features/team-leader/projects/TeamLeaderProjectDetails"));
const TeamLeaderTeams = lazy(() => import("./features/team-leader/teams/TeamLeaderTeams"));
const TeamLeaderTasks = lazy(() => import("./features/team-leader/tasks/TeamLeaderTasks"));
const TeamLeaderPerformance = lazy(() => import("./features/team-leader/performance/TeamLeaderPerformance"));
const TeamLeaderReports = lazy(() => import("./features/team-leader/reports/TeamLeaderReports"));
const TeamLeaderOvertime = lazy(() => import("./features/team-leader/overtime/TeamLeaderOvertime"));
const TeamLeaderAttendance = lazy(() => import("./features/team-leader/attendance/TeamLeaderAttendance"));

// HR Pages
const HRDashboard = lazy(() => import("./features/hr/dashboard/HRDashboard"));
const HREmployees = lazy(() => import("./features/hr/employee/HREmployees"));
const HRAttendance = lazy(() => import("./features/hr/attendance/HRAttendance"));
const HROvertime = lazy(() => import("./features/hr/overtime/HROvertime"));
const HRPayroll = lazy(() => import("./features/hr/payroll/HRPayroll"));
const HRLeaves = lazy(() => import("./features/hr/leaves/HRLeaves"));
const HRFinesRewards = lazy(() => import("./features/hr/fines-rewards/HRFinesRewards"));
const HRReports = lazy(() => import("./features/hr/reports/HRReports"));

// Admin Pages
const AdminDashboard = lazy(() => import("./features/admin/dashboard/AdminDashboard"));
const AdminUsers = lazy(() => import("./features/admin/users/AdminUsers"));
const AdminRoles = lazy(() => import("./features/admin/roles/AdminRoles"));
const AdminProjects = lazy(() => import("./features/admin/projects/AdminProjects"));
const CompanyAnalytics = lazy(() => import("./features/admin/analytics/CompanyAnalytics"));
const CompanySettings = lazy(() => import("./features/admin/settings/CompanySettings"));
const AdminAttendance = lazy(() => import("./features/admin/attendance/AdminAttendance"));
const AdminDisciplinary = lazy(() => import("./features/admin/disciplinary/AdminDisciplinary"));

// Finance Pages
const FinanceDashboard = lazy(() => import("./features/finance/dashboard/FinanceDashboard"));
const FinanceAttendance = lazy(() => import("./features/finance/attendance/FinanceAttendance"));
const FinanceSalaries = lazy(() => import("./features/finance/salaries/FinanceSalaries"));
const FinancePayroll = lazy(() => import("./features/finance/Payroll/FinancePayroll"));
const FinanceOvertime = lazy(() => import("./features/finance/Overtime/FinanceOvertime"));
const FinanceFinesRewards = lazy(() => import("./features/finance/fines-rewards/FinanceFinesRewards"));

// Shared Context

// Navigation
import {
  USER_ROLES,
  getNavigationByRole,
} from "./config/navigation";

function getPageByRole(
  role,
  path,
  label
) {
  if (role === USER_ROLES.MEMBER) {
    switch (path) {
      case "/dashboard": return <MemberDashboard />;
      case "/attendance": return <MemberAttendance />;
      case "/overtime": return <MemberOvertime />;
      case "/payslip": return <MemberPayslip />;
      case "/fines-rewards": return <MemberFinesRewards />;
      case "/projects": return <MemberProjectsTasks />;
      case "/profile": return <MemberProfile />;
      case "/notifications": return <Notifications role={role} />;
      default: return <PlaceholderPage title={label} />;
    }
  }

  if (role === USER_ROLES.TEAM_LEADER) {
    switch (path) {
      case "/dashboard": return <TeamLeaderDashboard />;
      case "/projects":
        return <TeamLeaderProjects />;
      case "/teams": return <TeamLeaderTeams />;
      case "/tasks": return <TeamLeaderTasks />;
      case "/performance": return <TeamLeaderPerformance />;
      case "/reports": return <TeamLeaderReports />;
      case "/overtime": return <TeamLeaderOvertime />;
      case "/attendance": return <TeamLeaderAttendance />;
      case "/profile": return <MemberProfile />;
      case "/notifications": return <Notifications role={role} />;
      default: return <PlaceholderPage title={label} />;
    }
  }

  if (role === USER_ROLES.HR) {
    switch (path) {
      case "/dashboard": return <HRDashboard />;
      case "/employees": return <HREmployees />;
      case "/attendance": return <HRAttendance />;
      case "/overtime": return <HROvertime />;
      case "/payroll": return <HRPayroll />;
      case "/leaves": return <HRLeaves />;
      case "/fines-rewards": return <HRFinesRewards />;
      case "/reports": return <HRReports />;
      case "/profile": return <MemberProfile />;
      case "/notifications": return <Notifications role={role} />;
      default: return <PlaceholderPage title={label} />;
    }
  }

  if (role === USER_ROLES.ADMIN) {
    switch (path) {
      case "/dashboard": return <AdminDashboard />;
      case "/users": return <AdminUsers />;
      case "/attendance": return <AdminAttendance />;
      case "/disciplinary": return <AdminDisciplinary />;
      case "/roles": return <AdminRoles />;
      case "/projects": return <AdminProjects />;
      case "/analytics": return <CompanyAnalytics />;
      case "/settings": return <CompanySettings />;
      case "/profile": return <MemberProfile />;
      case "/notifications": return <Notifications role={role} />;
      default: return <PlaceholderPage title={label} />;
    }
  }

  if (role === USER_ROLES.FINANCE) {
    switch (path) {
      case "/dashboard": return <FinanceDashboard />;
      case "/attendance": return <FinanceAttendance />;
      case "/salaries": return <FinanceSalaries />;
      case "/payroll": return <FinancePayroll />;
      case "/overtime": return <FinanceOvertime />;
      case "/fines-rewards": return <FinanceFinesRewards />;
      case "/profile": return <MemberProfile />;
      case "/notifications": return <Notifications role={role} />;
      default: return <PlaceholderPage title={label} />;
    }
  }

  return <PlaceholderPage title={label} />;
}

// Main application content
function AppContent() {
  const { user, isAuthenticated } = useAuth();

  const currentRole = user?.role;
  const navigationItems = getNavigationByRole(currentRole);

  return (
    <BrowserRouter>
      <Suspense
        fallback={
          <Box
            sx={{
              minHeight: "100vh",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <CircularProgress />
          </Box>
        }
      >
        <Routes>
        {/* Public Routes */}
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<Login />} />
        </Route>

        {/* Register Route - Admin & HR Only */}
        <Route element={<ProtectedRoute />}>
          <Route
            element={
              <RoleProtectedRoute
                allowedRoles={[USER_ROLES.ADMIN, USER_ROLES.HR]}
              />
            }
          >
            <Route path="/register" element={<Register />} />
          </Route>
        </Route>

        {/* Protected Routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout role={currentRole} />}>
            <Route
              path="/"
              element={<Navigate to="/dashboard" replace />}
            />

            {navigationItems.map((item) => (
              <Route
                key={item.path}
                path={item.path.slice(1)}
                element={getPageByRole(
                  currentRole,
                  item.path,
                  item.label
                )}
              />
            ))}

            {currentRole === USER_ROLES.TEAM_LEADER && (
              <Route
                path="projects/:projectId"
                element={
                  <TeamLeaderProjectDetails />
                }
              />
            )}

            <Route
              path="*"
              element={<Navigate to="/dashboard" replace />}
            />
          </Route>
        </Route>

        {/* Fallback */}
        <Route
          path="*"
          element={
            <Navigate
              to={isAuthenticated ? "/dashboard" : "/login"}
              replace
            />
          }
        />
      </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

// Application root
function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
