import {
  Box,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Badge,
} from "@mui/material";

import {
  DashboardRounded,
  AccessTimeRounded,
  PaymentsRounded,
  AccountBalanceWalletRounded,
  WorkspacePremiumRounded,
  FolderRounded,
  NotificationsRounded,
  GroupsRounded,
  AssessmentRounded,
  SettingsRounded,
  EventNoteRounded,
  PersonRounded,
  CardMembershipRounded,
  GridViewRounded,
} from "@mui/icons-material";

import { NavLink } from "react-router-dom";
import { getNavigationByRole, USER_ROLES } from "../../config/navigation";
import useUnreadNotifications from "../../hooks/useUnreadNotifications";
import { brand, text } from "../../theme/tokens";

const SIDEBAR_WIDTH = 248;

const iconMap = {
  Dashboard: DashboardRounded,
  "My Attendance": AccessTimeRounded,
  "My Overtime": EventNoteRounded,
  "My Payslip": PaymentsRounded,
  "Fines & Rewards": WorkspacePremiumRounded,
  "Projects & Tasks": FolderRounded,
  "My Profile": PersonRounded,
  Notifications: NotificationsRounded,
  Projects: FolderRounded,
  "Projects Overview": FolderRounded,
  Teams: GroupsRounded,
  Reports: AssessmentRounded,
  Employees: GroupsRounded,
  Attendance: AccessTimeRounded,
  Overtime: EventNoteRounded,
  Payroll: AccountBalanceWalletRounded,
  Users: GroupsRounded,
  "Company Settings": SettingsRounded,
  "Company Analytics": AssessmentRounded,
  Cards: CardMembershipRounded,
  Disciplinary: CardMembershipRounded,
  Salaries: PaymentsRounded,
};

const roleLabels = {
  [USER_ROLES.MEMBER]: "Employee",
  [USER_ROLES.TEAM_LEADER]: "Team Leader",
  [USER_ROLES.HR]: "HR Officer",
  [USER_ROLES.ADMIN]: "Admin",
  [USER_ROLES.FINANCE]: "Finance",
};

function Sidebar({
  role = USER_ROLES.MEMBER,
  variant = "permanent",
  mobileOpen = false,
  onClose = () => {},
}) {
  const navigationItems = getNavigationByRole(role);
  const unreadCount = useUnreadNotifications(role);

  const isTemporary = variant === "temporary";

  return (
    <Drawer
      variant={variant}
      open={isTemporary ? mobileOpen : true}
      onClose={onClose}
      ModalProps={{
        keepMounted: true,
      }}
      sx={{
        width: SIDEBAR_WIDTH,
        flexShrink: 0,
        "& .MuiDrawer-paper": {
          width: SIDEBAR_WIDTH,
          boxSizing: "border-box",
          backgroundColor: brand.navy,
          color: text.onNavy,
          border: "none",
          padding: "24px 16px",
        },
      }}
    >
      <Box
        sx={{ display: "flex", alignItems: "center", gap: 1.25, mb: 3.5, px: 1 }}
      >
        <Box
          sx={{
            width: 34,
            height: 34,
            borderRadius: "10px",
            backgroundColor: brand.blue,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <GridViewRounded sx={{ fontSize: 19, color: "#FFFFFF" }} />
        </Box>

        <Typography sx={{ fontSize: 16, fontWeight: 700, letterSpacing: "-0.01em" }}>
          Smart WorkSpace
        </Typography>
      </Box>

      <Box
        sx={{
          backgroundColor: "rgba(255,255,255,0.08)",
          borderRadius: "10px",
          padding: "10px 12px",
          mb: 2.5,
        }}
      >
        <Typography
          sx={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: "0.08em",
            mb: 0.25,
            color: text.onNavyMuted,
          }}
        >
          SIGNED IN AS
        </Typography>

        <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
          {roleLabels[role] || "Employee"}
        </Typography>
      </Box>

      <List disablePadding>
        {navigationItems.map((item) => {
          const Icon = iconMap[item.label] || DashboardRounded;

          return (
            <ListItemButton
              key={item.path}
              component={NavLink}
              to={item.path}
              onClick={isTemporary ? onClose : undefined}
              sx={{
                borderRadius: "10px",
                mb: 0.5,
                minHeight: 40,
                px: 1.25,
                color: "rgba(255,255,255,0.78)",
                "&.active": {
                  backgroundColor: "rgba(255,255,255,0.14)",
                  color: "#FFFFFF",
                },
                "&:hover": {
                  backgroundColor: "rgba(255,255,255,0.1)",
                },
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: 30,
                  color: "inherit",
                }}
              >
                {item.label === "Notifications" ? (
                  <Badge
                    badgeContent={unreadCount}
                    color="error"
                    invisible={unreadCount === 0}
                  >
                    <Icon sx={{ fontSize: 18 }} />
                  </Badge>
                ) : (
                  <Icon sx={{ fontSize: 18 }} />
                )}
              </ListItemIcon>

              <ListItemText
                primary={
                  <Typography sx={{ fontSize: 13, fontWeight: 500 }}>
                    {item.label}
                  </Typography>
                }
              />
            </ListItemButton>
          );
        })}
      </List>
    </Drawer>
  );
}

export default Sidebar;
