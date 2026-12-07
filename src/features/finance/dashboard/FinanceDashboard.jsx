import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Alert,
  Box,
  Button,
  Card,
  CardActionArea,
  Chip,
  CircularProgress,
  Stack,
  Typography,
} from "@mui/material";

import {
  AccountBalanceWalletOutlined,
  NotificationsActiveOutlined,
  GroupsOutlined,
  ReceiptLongOutlined,
  CardGiftcardOutlined,
  ArrowForwardRounded,
  TrendingUpRounded,
} from "@mui/icons-material";

import PageHeader from "../../../components/common/PageHeader";
import DetailsDialog from "../../../components/common/DetailsDialog";
import StatCard from "../../../components/common/StatCard";
import { formatCurrency } from "../../../utils/formatters";
import financeService from "../../../services/financeService";
import { getProjectById, getProjects } from "../../../services/projectService";
import { formatDate } from "../../../utils/formatters";

const financeModules = [
  {
    title: "Salaries",
    description: "Set and manage employee basic salaries.",
    path: "/salaries",
    icon: <GroupsOutlined />,
    color: "#2563EB",
    background: "#EFF6FF",
  },
  {
    title: "Payroll",
    description: "Review payroll records and employee payslips.",
    path: "/payroll",
    icon: <ReceiptLongOutlined />,
    color: "#7C3AED",
    background: "#F5F3FF",
  },
  {
    title: "Fines & Rewards",
    description: "Review employee fines and reward balances.",
    path: "/fines-rewards",
    icon: <CardGiftcardOutlined />,
    color: "#059669",
    background: "#ECFDF5",
  },
];

function FinanceDashboard() {
  const navigate = useNavigate();

  const [finesLoading, setFinesLoading] = useState(true);
  const [projects, setProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [projectsError, setProjectsError] = useState("");

  const [projectDetails, setProjectDetails] = useState(null);
  const [projectDetailsLoading, setProjectDetailsLoading] = useState(false);
  const [projectDetailsError, setProjectDetailsError] = useState("");

  useEffect(() => {
    const timer = setTimeout(async () => {
      setProjectsLoading(true);

      try {
        const response = await getProjects();
        setProjects(Array.isArray(response) ? response : []);
        setProjectsError("");
      } catch (projectsLoadError) {
        setProjects([]);
        setProjectsError(
          projectsLoadError.message || "Failed to load the project list."
        );
      } finally {
        setProjectsLoading(false);
      }
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  // GET /api/Project/{id} - the single project behind a row of the list.
  // A 404 means the project is gone, a 403 means this role may not read it.
  const openProjectDetails = async (project) => {
    setProjectDetails(project);
    setProjectDetailsLoading(true);
    setProjectDetailsError("");

    try {
      const fullProject = await getProjectById(project.id);

      setProjectDetails({ ...project, ...(fullProject || {}) });
    } catch (projectError) {
      console.error("Failed to load the project:", projectError);

      setProjectDetailsError(
        projectError.status === 404
          ? "This project no longer exists."
          : projectError.status === 403
            ? "You are not allowed to open this project."
            : projectError.message || "Failed to load the project details."
      );
    } finally {
      setProjectDetailsLoading(false);
    }
  };

  const [finesError, setFinesError] = useState("");

  const [fineTotals, setFineTotals] = useState({
    count: 0,
    total: 0,
    unpaid: 0,
  });

  const loadFineTotals = async () => {
    setFinesLoading(true);

    try {
      const response = await financeService.getFines();
      const list = Array.isArray(response) ? response : [];

      setFineTotals({
        count: list.length,
        total: list.reduce(
          (sum, fine) => sum + Number(fine.amount || 0),
          0
        ),
        unpaid: list
          .filter((fine) => fine.status !== "Paid")
          .reduce((sum, fine) => sum + Number(fine.amount || 0), 0),
      });

      setFinesError("");
    } catch (error) {
      console.error("Failed to load finance totals:", error);

      setFineTotals({ count: 0, total: 0, unpaid: 0 });
      setFinesError(error.message || "Failed to load finance totals.");
    } finally {
      setFinesLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadFineTotals();
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  const dashboardStats = [
    {
      title: "Finance Modules",
      value: String(financeModules.length).padStart(2, "0"),
      subtitle: "Available sections",
      icon: <AccountBalanceWalletOutlined />,
      color: "#2563EB",
      bgColor: "#EFF6FF",
    },
    {
      title: "Total Fines",
      value: finesLoading ? "..." : formatCurrency(fineTotals.total),
      subtitle: finesLoading
        ? "Loading from the backend"
        : `${fineTotals.count} fine record(s)`,
      icon: <ReceiptLongOutlined />,
      color: "#7C3AED",
      bgColor: "#F5F3FF",
    },
    {
      title: "Unpaid Fines",
      value: finesLoading ? "..." : formatCurrency(fineTotals.unpaid),
      subtitle: finesLoading
        ? "Loading from the backend"
        : "Awaiting payment",
      icon: <TrendingUpRounded />,
      color: "#D97706",
      bgColor: "#FFFBEB",
    },
  ];

  return (
    <Box sx={{ width: "100%", minWidth: 0 }}>
      {/* Page Header */}
      <PageHeader
        title="Finance Dashboard"
        subtitle="Your central workspace for financial operations and employee payments."
      />

      {finesError && (
        <Alert
          severity="error"
          sx={{ mb: 3, borderRadius: 2 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={loadFineTotals}
              sx={{ textTransform: "none" }}
            >
              Retry
            </Button>
          }
        >
          {finesError}
        </Alert>
      )}

      {/* Dashboard Statistics */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, minmax(0, 1fr))",
            lg: "repeat(3, minmax(0, 1fr))",
          },
          gap: 2.5,
          mb: 4,
        }}
      >
        {dashboardStats.map((stat) => (
          <StatCard
            key={stat.title}
            title={stat.title}
            value={stat.value}
            subtitle={stat.subtitle}
            icon={stat.icon}
            color={stat.color}
            bgColor={stat.bgColor}
          />
        ))}
      </Box>

      {/* Main Dashboard Content */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            lg: "minmax(0, 1.8fr) minmax(280px, 1fr)",
          },
          gap: 2.5,
          alignItems: "stretch",
        }}
      >
        {/* Finance Modules */}
        <Card
          elevation={0}
          sx={{
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 3,
            minWidth: 0,
          }}
        >
          <Box sx={{ p: { xs: 2, sm: 3 } }}>
            <Stack
              direction="row"
              spacing={2}
              sx={{ mb: 0.5, alignItems: "center", justifyContent: "space-between"}}
            >
              <Typography
                variant="h6" sx={{ fontWeight: 800 }}
                color="#17365D"
              >
                Finance Operations
              </Typography>

              <TrendingUpRounded
                sx={{ color: "primary.main", fontSize: 25 }}
              />
            </Stack>

            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mb: 3 }}
            >
              Select a module to access its features and operations.
            </Typography>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "repeat(2, minmax(0, 1fr))",
                },
                gap: 2,
              }}
            >
              {financeModules.map((module) => (
                <Card
                  key={module.path}
                  variant="outlined"
                  sx={{
                    borderRadius: 2.5,
                    borderColor: "divider",
                    transition: "all 0.2s ease",
                    "&:hover": {
                      borderColor: module.color,
                      boxShadow: "0 6px 18px rgba(15, 23, 42, 0.07)",
                      transform: "translateY(-3px)",
                    },
                  }}
                >
                  <CardActionArea
                    onClick={() => navigate(module.path)}
                    sx={{
                      height: "100%",
                      p: 2,
                      alignItems: "stretch",
                    }}
                  >
                    <Stack
                      direction="row" sx={{ alignItems: "flex-start" }}
                      spacing={1.5}
                    >
                      <Box
                        sx={{
                          width: 44,
                          height: 44,
                          borderRadius: 2,
                          bgcolor: module.background,
                          color: module.color,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                          "& svg": {
                            fontSize: 23,
                          },
                        }}
                      >
                        {module.icon}
                      </Box>

                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 700 }}
                          color="#17365D"
                        >
                          {module.title}
                        </Typography>

                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{
                            mt: 0.5,
                            lineHeight: 1.6,
                            minHeight: 44,
                          }}
                        >
                          {module.description}
                        </Typography>

                        <Stack
                          direction="row"
                          spacing={0.5}
                          sx={{
                            mt: 1.5,
                            color: module.color,
                            alignItems: "center"
                          }}
                        >
                          <Typography
                            variant="body2" sx={{ fontWeight: 700 }}
                          >
                            Open Module
                          </Typography>

                          <ArrowForwardRounded fontSize="small" />
                        </Stack>
                      </Box>
                    </Stack>
                  </CardActionArea>
                </Card>
              ))}
            </Box>
          </Box>
        </Card>

        {/* Notifications Overview */}
        <Card
          elevation={0}
          sx={{
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 3,
            minWidth: 0,
          }}
        >
          <Box
            sx={{
              p: { xs: 2, sm: 3 },
              height: "100%",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Stack
              direction="row"
              spacing={1.5}
              sx={{ mb: 1, alignItems: "center"}}
            >
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: 2,
                  bgcolor: "#FDF2F8",
                  color: "#DB2777",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <NotificationsActiveOutlined />
              </Box>

              <Typography
                variant="h6" sx={{ fontWeight: 800 }}
                color="#17365D"
              >
                Notifications
              </Typography>
            </Stack>

            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 1, lineHeight: 1.7 }}
            >
              Keep track of important updates and financial activities
              through your notifications center.
            </Typography>

            <Box
              sx={{
                mt: 3,
                p: 2.5,
                borderRadius: 2.5,
                bgcolor: "#F8FAFC",
                border: "1px solid",
                borderColor: "#E2E8F0",
              }}
            >
              <Typography
                variant="subtitle2" sx={{ fontWeight: 700 }}
                color="#17365D"
              >
                Notifications Center
              </Typography>

              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 0.7, lineHeight: 1.6 }}
              >
                View and manage your finance-related notifications
                from one place.
              </Typography>
            </Box>

            <Box sx={{ flexGrow: 1, minHeight: 24 }} />

            <Button
              fullWidth
              variant="contained"
              endIcon={<ArrowForwardRounded />}
              onClick={() => navigate("/notifications")}
              sx={{
                mt: 3,
                py: 1.2,
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 700,
                bgcolor: "#17365D",
                "&:hover": {
                  bgcolor: "#102A4C",
                },
              }}
            >
              View Notifications
            </Button>
          </Box>
        </Card>
      </Box>

      {/* Projects - GET /api/Project, open to any signed-in role */}
      <Card elevation={0} sx={{ p: 2.5, borderRadius: 3, mt: 3 }}>
        <Stack
          direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mb: 2 }}
          spacing={2}
        >
          <Stack direction="row" sx={{ alignItems: "center" }} spacing={1}>
            <GroupsOutlined fontSize="small" color="primary" />

            <Typography sx={{ fontSize: 16, fontWeight: 700 }}>
              Projects
            </Typography>

            <Chip
              label="Read only"
              size="small"
              variant="outlined"
              sx={{ height: 20, fontSize: 10 }}
            />
          </Stack>

          <Typography sx={{ fontSize: 11 }} color="text.secondary">
            From the project list endpoint
          </Typography>
        </Stack>

        {projectsLoading ? (
          <Box sx={{ py: 3, display: "flex", justifyContent: "center" }}>
            <CircularProgress size={24} />
          </Box>
        ) : projectsError ? (
          <Alert severity="error" sx={{ borderRadius: 2 }}>
            {projectsError}
          </Alert>
        ) : projects.length === 0 ? (
          <Typography sx={{ fontSize: 12 }} color="text.secondary">
            No projects have been created yet.
          </Typography>
        ) : (
          <Stack spacing={1}>
            {projects.slice(0, 6).map((project) => (
              <Stack
                key={project.id}
                direction={{ xs: "column", sm: "row" }}
                spacing={1}
                onClick={() => openProjectDetails(project)}
                title="Open this project"
                sx={{
                  p: 1.5,
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: 2,
                  alignItems: { xs: "flex-start", sm: "center" },
                  justifyContent: "space-between",
                  cursor: "pointer",
                  "&:hover": { backgroundColor: "#F8FAFC" },
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontSize: 13, fontWeight: 600 }} noWrap>
                    {project.name}
                  </Typography>

                  <Typography sx={{ fontSize: 11 }} color="text.secondary" noWrap>
                    {project.leaderName || "No team leader"}
                  </Typography>
                </Box>

                <Chip
                  label={project.status || "Unknown"}
                  size="small"
                  sx={{ height: 22, fontSize: 10, fontWeight: 600 }}
                />

                <Typography sx={{ fontSize: 11 }} color="text.secondary">
                  {formatDate(project.startDate, "—")} →{" "}
                  {formatDate(project.expectedEndDate, "—")}
                </Typography>
              </Stack>
            ))}

            {projects.length > 6 && (
              <Typography sx={{ fontSize: 10 }} color="text.secondary">
                Showing 6 of {projects.length} projects.
              </Typography>
            )}
          </Stack>
        )}
      </Card>

      <DetailsDialog
        open={Boolean(projectDetails)}
        onClose={() => setProjectDetails(null)}
        title="Project details"
        loading={projectDetailsLoading}
        error={projectDetailsError}
        fields={
          projectDetails
            ? [
                { label: "Project", value: projectDetails.name },
                { label: "Team leader", value: projectDetails.leaderName },
                { label: "Status", value: projectDetails.status },
                { label: "Start", value: formatDate(projectDetails.startDate, "—") },
                { label: "Expected end", value: formatDate(projectDetails.expectedEndDate, "—") },
                { label: "Tasks", value: projectDetails.totalTasks },
                { label: "Completed tasks", value: projectDetails.completedTasks },
              ]
            : []
        }
      />
    </Box>
  );
}

export default FinanceDashboard;