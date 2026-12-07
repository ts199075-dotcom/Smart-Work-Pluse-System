import { useEffect, useMemo, useState } from "react";

import {
  Alert,
  Box,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import {
  AdminPanelSettingsOutlined,
  BadgeOutlined,
  GroupsOutlined,
  PersonOutlineRounded,
  SavingsOutlined,
} from "@mui/icons-material";

import PageHeader from "../../../components/common/PageHeader";
import adminService from "../../../services/adminService";
import { mapMember } from "../adminMappers";

// The five roles the backend enforces (SmartWorkSpasePLL/Utilise/DS.cs) and
// the endpoints each one is allowed to call. There is no endpoint that creates
// or edits roles or permissions, so this page is read only: it shows the real
// roles and the real number of users in each.
const roles = [
  {
    id: "admin",
    name: "Admin",
    icon: <AdminPanelSettingsOutlined />,
    color: "#DC2626",
    bg: "#FEF2F2",
    access:
      "Members, projects, attendance records, cards, fines, notifications and company settings.",
  },
  {
    id: "team-leader",
    name: "Manager",
    icon: <GroupsOutlined />,
    color: "#0891B2",
    bg: "#ECFEFF",
    access:
      "The projects they lead and their details, notifications, plus project and task writes.",
  },
  {
    id: "hr",
    name: "HR",
    icon: <BadgeOutlined />,
    color: "#7C3AED",
    bg: "#F5F3FF",
    access:
      "Attendance records, cards and notifications, and registering new employees.",
  },
  {
    id: "finance",
    name: "Finance",
    icon: <SavingsOutlined />,
    color: "#16A34A",
    bg: "#F0FDF4",
    access: "Fines, basic salaries and notifications.",
  },
  {
    id: "member",
    name: "Employee",
    icon: <PersonOutlineRounded />,
    color: "#2563EB",
    bg: "#EFF6FF",
    access:
      "Their own attendance, their own cards, their own tasks, overtime and profile.",
  },
];

function AdminRoles() {
  const [members, setMembers] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        const response = await adminService.getMembers();

        setMembers((Array.isArray(response) ? response : []).map(mapMember));
        setError("");
      } catch (loadError) {
        console.error("Failed to load members:", loadError);

        setMembers(null);
        setError(loadError.message || "Failed to load members.");
      } finally {
        setLoading(false);
      }
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  const usersCountByRole = useMemo(() => {
    if (!members) return {};

    const result = {};

    roles.forEach((role) => {
      result[role.id] = members.filter(
        (member) => member.role === role.id
      ).length;
    });

    return result;
  }, [members]);

  return (
    <Box sx={{ pb: 4 }}>
      <PageHeader
        title="Roles & Permissions"
        subtitle="The roles the backend enforces and the users in each one"
      />

      <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
        Read only: the backend has no endpoint that creates or edits roles or
        permissions, so nothing on this page can be changed. The five roles
        below are the ones the backend enforces today, and each card shows how
        many users hold it, from GET /api/Admin/ShowAllMembers.
      </Alert>

      {error ? (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      ) : null}

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress />
        </Box>
      ) : null}

      {!loading ? (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              md: "repeat(2, 1fr)",
              xl: "repeat(3, 1fr)",
            },
            gap: 2,
          }}
        >
          {roles.map((role) => (
            <Paper
              key={role.id}
              elevation={0}
              sx={{
                p: 3,
                borderRadius: 3,
                border: "1px solid",
                borderColor: "divider",
                height: "100%",
              }}
            >
              <Stack
                direction="row"
                spacing={1.5}
                sx={{ alignItems: "center", mb: 2 }}
              >
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 2,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: role.bg,
                    color: role.color,
                    fontSize: 24,
                  }}
                >
                  {role.icon}
                </Box>

                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontSize: 16, fontWeight: 800 }} color="#17365D">
                    {role.name}
                  </Typography>
                </Box>

                <Chip
                  label={
                    members
                      ? `${usersCountByRole[role.id] || 0} ${
                          (usersCountByRole[role.id] || 0) === 1
                            ? "user"
                            : "users"
                        }`
                      : "—"
                  }
                  size="small"
                  sx={{ ml: "auto", fontWeight: 600 }}
                />
              </Stack>

              <Typography sx={{ fontSize: 13 }} color="text.secondary">
                {role.access}
              </Typography>
            </Paper>
          ))}
        </Box>
      ) : null}
    </Box>
  );
}

export default AdminRoles;
