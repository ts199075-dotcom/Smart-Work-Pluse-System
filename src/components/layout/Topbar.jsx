import {
  AppBar,
  Toolbar,
  Box,
  Typography,
  IconButton,
  InputBase,
  Avatar,
  Badge,
  Breadcrumbs,
  Link,
  Tooltip,
} from "@mui/material";

import {
  SearchRounded,
  NotificationsNoneRounded,
  NavigateNextRounded,
  MenuRounded,
  LogoutRounded,
} from "@mui/icons-material";

import {
  Link as RouterLink,
  useLocation,
  useNavigate,
} from "react-router-dom";

import { getNavigationByRole } from "../../config/navigation";
import { useAuth } from "../../contexts/AuthContext";
import useUnreadNotifications from "../../hooks/useUnreadNotifications";
import { brand, surface, text } from "../../theme/tokens";

const ROLE_LABELS = {
  member: "Employee",
  "team-leader": "Team Leader",
  hr: "HR Officer",
  admin: "Admin",
  finance: "Finance",
};

function Topbar({
  userName = "User",
  userEmail = "",
  role = "member",
  userInitials = "U",
  onMenuClick,
}) {
  const location = useLocation();
  const navigate = useNavigate();

  const { logout } = useAuth();

  const userRole = ROLE_LABELS[role] || role;
  const navigationItems = getNavigationByRole(role);
  const unreadCount = useUnreadNotifications(role);

  const currentPage = navigationItems.find(
    (item) => item.path === location.pathname
  );

  const isProjectDetails =
    role === "team-leader" &&
    /^\/projects\/[^/]+$/.test(location.pathname);

  const pageTitle = isProjectDetails
    ? "Project Details"
    : currentPage?.label || "Dashboard";

  const hasNotifications = navigationItems.some(
    (item) => item.path === "/notifications"
  );

  const handleNotificationsClick = () => {
    navigate("/notifications");
  };

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <AppBar
      position="static"
      elevation={0}
      sx={{
        backgroundColor: surface.card,
        color: text.primary,
        borderBottom: `1px solid ${surface.border}`,
        width: "100%",
        boxShadow: "none",
      }}
    >
      <Toolbar
        sx={{
          minHeight: "76px !important",
          px: { xs: 2, md: 4 },
          display: "flex",
          flexDirection: "row",
          flexWrap: "nowrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: { xs: 1, md: 2 },
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.5,
            minWidth: 0,
            flex: 1,
          }}
        >
          <IconButton
            onClick={onMenuClick}
            aria-label="Open navigation menu"
            sx={{
              display: { xs: "flex", md: "none" },
              color: brand.navy,
              flexShrink: 0,
            }}
          >
            <MenuRounded />
          </IconButton>

          <Box sx={{ minWidth: 0, overflow: "hidden" }}>
            <Breadcrumbs
              separator={<NavigateNextRounded sx={{ fontSize: 16, color: text.muted }} />}
              sx={{
                "& .MuiBreadcrumbs-ol": {
                  flexWrap: "nowrap",
                  minWidth: 0,
                },
                "& .MuiBreadcrumbs-li": {
                  flexShrink: 0,
                  minWidth: 0,
                },
                "& .MuiBreadcrumbs-li:last-of-type": {
                  flexShrink: 1,
                },
                "& .MuiBreadcrumbs-separator": {
                  flexShrink: 0,
                  mx: 0.5,
                },
              }}
            >
              <Link
                component={RouterLink}
                to="/dashboard"
                underline="none"
                color="inherit"
                sx={{
                  fontSize: 13,
                  color: text.secondary,
                  whiteSpace: "nowrap",
                  "&:hover": { color: brand.navy },
                }}
              >
                Workspace
              </Link>

              <Typography
                sx={{ fontSize: 13, fontWeight: 600, color: brand.navy }}
                noWrap
              >
                {pageTitle}
              </Typography>
            </Breadcrumbs>
          </Box>
        </Box>

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            gap: { xs: 0.5, sm: 1, md: 1.5 },
            flexShrink: 0,
          }}
        >
          <Box
            sx={{
              display: { xs: "none", sm: "flex" },
              alignItems: "center",
              backgroundColor: surface.sunken,
              border: `1px solid ${surface.border}`,
              borderRadius: "10px",
              px: 1.5,
              width: { sm: 160, md: 260 },
              height: 40,
            }}
          >
            <SearchRounded sx={{ color: text.muted, mr: 1, fontSize: 19 }} />

            <InputBase
              placeholder="Search employees, projects, tasks"
              sx={{
                fontSize: 13,
                width: "100%",
                "& input::placeholder": { color: text.muted, opacity: 1 },
              }}
            />
          </Box>

          {hasNotifications && (
            <Tooltip title="Notifications">
              <IconButton
                onClick={handleNotificationsClick}
                aria-label="Open notifications"
                sx={{
                  color: text.secondary,
                  flexShrink: 0,
                  "&:hover": { backgroundColor: surface.sunken },
                }}
              >
                <Badge
                  badgeContent={unreadCount}
                  color="error"
                  max={99}
                  invisible={unreadCount === 0}
                  sx={{
                    "& .MuiBadge-badge": {
                      fontSize: 10,
                      fontWeight: 700,
                      height: 17,
                      minWidth: 17,
                      px: 0.5,
                    },
                  }}
                >
                  <NotificationsNoneRounded sx={{ fontSize: 21 }} />
                </Badge>
              </IconButton>
            </Tooltip>
          )}

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.25,
              whiteSpace: "nowrap",
              pl: { xs: 0, md: 1 },
              borderLeft: { xs: "none", md: `1px solid ${surface.borderSoft}` },
            }}
          >
            <Avatar
              sx={{
                width: 36,
                height: 36,
                backgroundColor: brand.blueTint,
                color: brand.blue,
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              {userInitials}
            </Avatar>

            <Box sx={{ display: { xs: "none", md: "block" } }}>
              <Typography
                sx={{ fontSize: 13, fontWeight: 600, color: brand.navy, lineHeight: 1.3 }}
              >
                {userName}
              </Typography>

              <Tooltip title={userEmail || ""}>
                <Typography
                  sx={{ fontSize: 12, color: text.secondary, lineHeight: 1.3 }}
                >
                  {userRole}
                </Typography>
              </Tooltip>
            </Box>
          </Box>

          <Tooltip title="Sign out">
            <IconButton
              onClick={handleLogout}
              aria-label="Sign out"
              sx={{
                color: text.secondary,
                "&:hover": { backgroundColor: "#FEE2E2", color: "#B91C1C" },
              }}
            >
              <LogoutRounded sx={{ fontSize: 20 }} />
            </IconButton>
          </Tooltip>
        </Box>
      </Toolbar>
    </AppBar>
  );
}

export default Topbar;
