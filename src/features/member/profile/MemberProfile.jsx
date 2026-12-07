import { useEffect, useState } from "react";

import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import {
  AddAPhotoRounded,
  ArrowForwardRounded,
  BusinessRounded,
  CheckCircleRounded,
  CloseRounded,
  EditRounded,
  EmailRounded,
  FingerprintRounded,
  KeyRounded,
  LocationCityRounded,
  LocationOnRounded,
  LockRounded,
  PaymentsRounded,
  PersonRounded,
  PhoneRounded,
  SecurityRounded,
  VisibilityRounded,
  VisibilityOffRounded,
  WcRounded,
  WorkRounded,
} from "@mui/icons-material";

import {
  getMyProfile,
  updateMyProfile,
  updateMyPassword,
} from "../../../services/profileService";

import { useAuth } from "../../../contexts/AuthContext";
import { formatCurrency } from "../../../utils/formatters";

/* Backend URL */
// Uploaded pictures are served by the API out of wwwroot/images. The Vite dev
// server proxies /images to the backend, so the default stays relative and the
// browser never has to trust the backend's self-signed certificate. Set
// VITE_API_ORIGIN only when the backend is hosted somewhere else.
const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || "";

const COLORS = {
  primary: "#2563EB",
  primaryDark: "#1746A2",
  text: "#172B4D",
  secondary: "#64748B",
  border: "#E8EDF4",
  background: "#F7F9FC",
  lightBlue: "#EFF6FF",
  green: "#15803D",
};

const cardSx = {
  height: "100%",
  border: `1px solid ${COLORS.border}`,
  borderRadius: "16px",
  boxShadow: "0 2px 10px rgba(15, 35, 65, 0.025)",
  bgcolor: "#FFFFFF",
};

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: "10px",
    bgcolor: "#FFFFFF",
  },
};

/* Image URL Helper */

function getImageUrl(path) {
  if (!path || typeof path !== "string") return "";

  const imagePath = path.trim();

  if (
    imagePath.startsWith("http://") ||
    imagePath.startsWith("https://") ||
    imagePath.startsWith("data:")
  ) {
    return imagePath;
  }

  const fileName = imagePath
    .replace(/\\/g, "/")
    .split("/")
    .pop();

  // Accounts created before the backend shortened the stored name keep the
  // original file name, which can contain spaces, # or %. Encode it, or the
  // request lands on the wrong path and the avatar silently falls back.
  return `${API_ORIGIN}/images/${encodeURIComponent(fileName)}`;
}

function getInitials(name) {
  if (!name || typeof name !== "string") return "U";

  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function getGenderLabel(gender) {
  if (gender === 0 || gender === "0") return "Male";
  if (gender === 1 || gender === "1") return "Female";

  return "Not available";
}

function getRoleLabel(role) {
  const normalizedRole = String(role || "")
    .trim()
    .toLowerCase()
    .replace(/_/g, "-");

  const roles = {
    admin: "Admin",
    administrator: "Admin",
    member: "Employee",
    employee: "Employee",
    "team-leader": "Team Leader",
    manager: "Manager",
    hr: "Human Resources",
    finance: "Finance",
  };

  return roles[normalizedRole] || role || "User";
}

function normalizeProfile(response) {
  const result = response?.data ?? response?.Data ?? response;

  return {
    fullName: result?.fullName ?? result?.FullName ?? "",
    email: result?.email ?? result?.Email ?? "",
    phone: result?.phone ?? result?.Phone ?? "",
    department: result?.department ?? result?.Department ?? "",
    city: result?.city ?? result?.City ?? "",
    gavernate: result?.gavernate ?? result?.Gavernate ?? "",
    gender: result?.gender ?? result?.Gender ?? 0,
    basicSalary: result?.basicSalary ?? result?.BasicSalary,
    managerId: result?.managerId ?? result?.ManagerId,
    imageUrl: result?.imageUrl ?? result?.ImageUrl ?? "",
  };
}

/* Reusable section heading */

function SectionHeading({ title, subtitle, icon }) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
      <Box
        sx={{
          width: 42,
          height: 42,
          borderRadius: "11px",
          bgcolor: COLORS.lightBlue,
          color: COLORS.primary,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        {icon}
      </Box>

      <Box>
        <Typography
          sx={{
            fontWeight: 750,
            color: COLORS.text,
            fontSize: "0.98rem",
          }}
        >
          {title}
        </Typography>

        <Typography
          variant="caption"
          sx={{ color: COLORS.secondary }}
        >
          {subtitle}
        </Typography>
      </Box>
    </Stack>
  );
}

/* Reusable information item */

function InfoItem({ icon, label, value }) {
  const displayValue =
    value !== null && value !== undefined && value !== ""
      ? value
      : "Not available";

  return (
    <Stack
      direction="row"
      spacing={1.5}
      sx={{
        minWidth: 0,
        py: 1,
        alignItems: "center"
      }}
    >
      <Box
        sx={{
          width: 39,
          height: 39,
          flexShrink: 0,
          borderRadius: "10px",
          bgcolor: "#F4F7FB",
          color: "#64748B",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {icon}
      </Box>

      <Box sx={{ minWidth: 0 }}>
        <Typography
          sx={{
            fontSize: "0.75rem",
            color: COLORS.secondary,
            mb: 0.35,
          }}
        >
          {label}
        </Typography>

        <Typography
          sx={{
            fontSize: "0.9rem",
            fontWeight: 650,
            color: COLORS.text,
            overflowWrap: "anywhere",
          }}
        >
          {displayValue}
        </Typography>
      </Box>
    </Stack>
  );
}

/* Reusable card wrapper */

function ProfileSection({ title, subtitle, icon, children }) {
  return (
    <Card sx={cardSx}>
      <CardContent sx={{ p: { xs: 2.3, md: 3 } }}>
        <SectionHeading
          title={title}
          subtitle={subtitle}
          icon={icon}
        />

        <Divider sx={{ my: 2.5, borderColor: "#EDF1F6" }} />

        {children}
      </CardContent>
    </Card>
  );
}

function MemberProfile() {
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editing, setEditing] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [imagePreview, setImagePreview] = useState("");
  const [imageFailed, setImageFailed] = useState(false);

  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    gender: 0,
    gavernate: "",
    city: "",
    image: null,
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [passwordLoading, setPasswordLoading] = useState(false);

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const role = getRoleLabel(user?.role ?? user?.Role);

  const imageUrl = getImageUrl(profile?.imageUrl);

  const fullName = profile?.fullName || "User";

  const passwordFields = [
    {
      name: "currentPassword",
      label: "Current Password",
      key: "current",
    },
    {
      name: "newPassword",
      label: "New Password",
      key: "new",
    },
    {
      name: "confirmPassword",
      label: "Confirm New Password",
      key: "confirm",
    },
  ];

  /* Load profile */

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getMyProfile();
      const data = normalizeProfile(response);

      setProfile(data);

      setFormData({
        fullName: data.fullName || "",
        phone: data.phone || "",
        gender: Number(data.gender ?? 0),
        gavernate: data.gavernate || "",
        city: data.city || "",
        image: null,
      });

      setImageFailed(false);
    } catch (err) {
      console.error("Profile fetch error:", err);
      setError(err.message || "Failed to load profile information.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Load after mount so the first paint is not blocked by the request.
    const timeoutId = window.setTimeout(loadProfile, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

  /* Clean up image preview */

  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  /* Profile editing */

  const handleEdit = () => {
    setError("");
    setSuccess("");

    setFormData({
      fullName: profile.fullName || "",
      phone: profile.phone || "",
      gender: Number(profile.gender ?? 0),
      gavernate: profile.gavernate || "",
      city: profile.city || "",
      image: null,
    });

    setImagePreview("");
    setEditing(true);
  };

  const handleCancelEdit = () => {
    if (saving) return;

    setEditing(false);
    setImagePreview("");
    setError("");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must not exceed 5 MB.");
      event.target.value = "";
      return;
    }

    setError("");

    setFormData((previous) => ({
      ...previous,
      image: file,
    }));

    setImagePreview(URL.createObjectURL(file));
    event.target.value = "";
  };

  const handleSaveProfile = async () => {
    setError("");
    setSuccess("");

    if (
      !formData.fullName.trim() ||
      !formData.phone.trim() ||
      !formData.gavernate.trim() ||
      !formData.city.trim()
    ) {
      setError("Please fill in all required fields.");
      return;
    }

    try {
      setSaving(true);

      await updateMyProfile({
        fullName: formData.fullName,
        phone: formData.phone,
        gavernate: formData.gavernate,
        city: formData.city,
        gender: formData.gender,
        image: formData.image,
      });

      const response = await getMyProfile();
      const updatedProfile = normalizeProfile(response);

      setProfile(updatedProfile);

      setFormData({
        fullName: updatedProfile.fullName || "",
        phone: updatedProfile.phone || "",
        gender: Number(updatedProfile.gender ?? 0),
        gavernate: updatedProfile.gavernate || "",
        city: updatedProfile.city || "",
        image: null,
      });

      setImagePreview("");
      setImageFailed(false);
      setEditing(false);

      setSuccess("Your profile has been updated successfully.");
    } catch (err) {
      console.error("Profile update error:", err);
      setError(err.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  /* Password handling */

  const handlePasswordChange = (event) => {
    const { name, value } = event.target;

    setPasswordData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const togglePasswordVisibility = (key) => {
    setShowPasswords((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
  };

  const resetPasswordForm = () => {
    setPasswordData({
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });

    setShowPasswords({
      current: false,
      new: false,
      confirm: false,
    });
  };

  const handleOpenPasswordDialog = () => {
    setError("");
    setSuccess("");
    resetPasswordForm();
    setPasswordDialogOpen(true);
  };

  const handleClosePasswordDialog = () => {
    if (passwordLoading) return;

    setPasswordDialogOpen(false);
    resetPasswordForm();
    setError("");
  };

  const handleUpdatePassword = async () => {
    setError("");
    setSuccess("");

    const {
      currentPassword,
      newPassword,
      confirmPassword,
    } = passwordData;

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Please fill in all password fields.");
      return;
    }

    if (newPassword.length < 6) {
      setError("New password must contain at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setError("New password must be different from current password.");
      return;
    }

    try {
      setPasswordLoading(true);

      await updateMyPassword(passwordData);

      setPasswordDialogOpen(false);
      resetPasswordForm();

      setSuccess("Your password has been updated successfully.");
    } catch (err) {
      console.error("Password update error:", err);
      setError(err.message || "Failed to update password.");
    } finally {
      setPasswordLoading(false);
    }
  };

  /* Employment information */

  const employmentFields = [
    {
      label: "Department",
      value: profile?.department,
      icon: <BusinessRounded fontSize="small" />,
    },
    {
      label: "Basic Salary",
      value:
        profile?.basicSalary !== null &&
        profile?.basicSalary !== undefined
          ? formatCurrency(profile.basicSalary)
          : "Not available",
      icon: <PaymentsRounded fontSize="small" />,
    },
  ];

  /* Loading */

  if (loading && !profile) {
    return (
      <Box sx={{ minHeight: "450px", display: "flex", justifyContent: "center", alignItems: "center" }}
      >
        <CircularProgress />
      </Box>
    );
  }

  /* Error state */

  if (!profile) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">
          {error || "Profile information not found."}
        </Alert>

        <Button onClick={loadProfile} sx={{ mt: 2 }}>
          Try Again
        </Button>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        pb: 5,
        width: "100%",
        maxWidth: "1200px",
        mx: "auto",
      }}
    >
      {/* PAGE HEADER */}

      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{ mb: 3.5, justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" }}}
      >
        <Box>
          <Typography
            sx={{
              fontSize: { xs: "1.6rem", md: "1.9rem" },
              fontWeight: 800,
              color: COLORS.text,
              letterSpacing: "-0.8px",
            }}
          >
            My Profile
          </Typography>

          <Typography
            sx={{
              color: COLORS.secondary,
              fontSize: "0.9rem",
              mt: 0.6,
            }}
          >
            Manage your personal details and account preferences.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<EditRounded />}
          onClick={handleEdit}
          sx={{
            px: 2.5,
            py: 1.15,
            borderRadius: "10px",
            bgcolor: COLORS.primary,
            textTransform: "none",
            fontWeight: 700,
            boxShadow: "none",
            "&:hover": {
              bgcolor: COLORS.primaryDark,
              boxShadow: "none",
            },
          }}
        >
          Edit Profile
        </Button>
      </Stack>

      {/* NOTIFICATIONS */}

      {error && !editing && !passwordDialogOpen && (
        <Alert
          severity="error"
          onClose={() => setError("")}
          sx={{ mb: 2.5, borderRadius: "10px" }}
        >
          {error}
        </Alert>
      )}

      {success && (
        <Alert
          severity="success"
          onClose={() => setSuccess("")}
          sx={{ mb: 2.5, borderRadius: "10px" }}
        >
          {success}
        </Alert>
      )}

      {/* PROFILE OVERVIEW */}

      <Card
        sx={{
          ...cardSx,
          mb: 3,
          overflow: "hidden",
        }}
      >
        <Box
          sx={{
            height: "7px",
            background: `linear-gradient(90deg, ${COLORS.primaryDark}, #60A5FA)`,
          }}
        />

        <CardContent
          sx={{
            p: { xs: 2.5, md: 3.5 },
          }}
        >
          <Stack
            direction={{ xs: "column", sm: "row" }} sx={{ alignItems: { xs: "center", sm: "center" } }}
            spacing={2.5}
          >
            <Avatar
              key={imageUrl}
              src={!imageFailed ? imageUrl : undefined}
              onError={() => {
                console.error("Profile image failed to load:", imageUrl);
                setImageFailed(true);
              }}
              sx={{
                width: 112,
                height: 112,
                bgcolor: "#DBEAFE",
                color: COLORS.primaryDark,
                fontSize: 34,
                fontWeight: 800,
                border: "4px solid #FFFFFF",
                boxShadow: "0 0 0 1px #DCE5F1",
                flexShrink: 0,
              }}
            >
              {getInitials(fullName)}
            </Avatar>

            <Box sx={{ flex: 1, minWidth: 0, textAlign: { xs: "center", sm: "left" } }}
            >
              <Typography
                sx={{
                  fontSize: { xs: "1.35rem", md: "1.6rem" },
                  fontWeight: 800,
                  color: COLORS.text,
                  overflowWrap: "anywhere",
                }}
              >
                {fullName}
              </Typography>

              <Stack
                direction="row"
                spacing={0.8}
                sx={{ mt: 0.7, alignItems: "center", justifyContent: { xs: "center", sm: "flex-start" }}}
              >
                <EmailRounded
                  sx={{ fontSize: 16, color: COLORS.secondary }}
                />

                <Typography
                  sx={{
                    color: COLORS.secondary,
                    fontSize: "0.88rem",
                    overflowWrap: "anywhere",
                  }}
                >
                  {profile.email || "No email available"}
                </Typography>
              </Stack>

              <Stack
                direction="row"
                spacing={1}
                sx={{ mt: 1.5, gap: 1, alignItems: "center", justifyContent: { xs: "center", sm: "flex-start" }, flexWrap: "wrap"}}
              >
                <Box
                  sx={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 0.7,
                    px: 1.3,
                    py: 0.65,
                    borderRadius: "7px",
                    bgcolor: COLORS.lightBlue,
                    color: COLORS.primaryDark,
                    fontSize: "0.78rem",
                    fontWeight: 750,
                  }}
                >
                  <WorkRounded sx={{ fontSize: 15 }} />
                  {role}
                </Box>

                <Box
                  sx={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 0.7,
                    px: 1.3,
                    py: 0.65,
                    borderRadius: "7px",
                    bgcolor: "#F0FDF4",
                    color: COLORS.green,
                    fontSize: "0.78rem",
                    fontWeight: 700,
                  }}
                >
                  <CheckCircleRounded sx={{ fontSize: 15 }} />
                  Active Account
                </Box>
              </Stack>
            </Box>

            <Box
              sx={{
                minWidth: { sm: 170 },
                textAlign: { xs: "center", sm: "right" },
                alignSelf: { sm: "center" },
              }}
            >
              <Typography
                sx={{
                  color: COLORS.secondary,
                  fontSize: "0.75rem",
                  mb: 0.5,
                }}
              >
                ACCOUNT ROLE
              </Typography>

              <Typography
                sx={{
                  color: COLORS.text,
                  fontWeight: 750,
                  fontSize: "0.95rem",
                }}
              >
                {role}
              </Typography>

              <Typography
                sx={{
                  color: COLORS.secondary,
                  fontSize: "0.8rem",
                  mt: 0.5,
                }}
              >
                {profile.department || "No department"}
              </Typography>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      {/* MAIN INFORMATION */}

      <Grid container spacing={2.5}>
        {/* PERSONAL INFORMATION */}

        <Grid size={{ xs: 12, md: 7 }}>
          <ProfileSection
            title="Personal Information"
            subtitle="Your personal and contact details"
            icon={<PersonRounded />}
          >
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <InfoItem
                  icon={<PersonRounded fontSize="small" />}
                  label="Full Name"
                  value={profile.fullName}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <InfoItem
                  icon={<EmailRounded fontSize="small" />}
                  label="Email Address"
                  value={profile.email}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <InfoItem
                  icon={<PhoneRounded fontSize="small" />}
                  label="Phone Number"
                  value={profile.phone}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <InfoItem
                  icon={<WcRounded fontSize="small" />}
                  label="Gender"
                  value={getGenderLabel(profile.gender)}
                />
              </Grid>
            </Grid>
          </ProfileSection>
        </Grid>

        {/* EMPLOYMENT INFORMATION */}

        <Grid size={{ xs: 12, md: 5 }}>
          <ProfileSection
            title="Employment Details"
            subtitle="Your current work information"
            icon={<WorkRounded />}
          >
            <Stack spacing={1.5}>
              {employmentFields.map((field) => (
                <InfoItem
                  key={field.label}
                  icon={field.icon}
                  label={field.label}
                  value={field.value}
                />
              ))}
            </Stack>
          </ProfileSection>
        </Grid>

        {/* LOCATION INFORMATION */}

        <Grid size={{ xs: 12 }}>
          <ProfileSection
            title="Location Information"
            subtitle="Your registered address"
            icon={<LocationOnRounded />}
          >
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <InfoItem
                  icon={<LocationCityRounded fontSize="small" />}
                  label="Governorate"
                  value={profile.gavernate}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <InfoItem
                  icon={<LocationOnRounded fontSize="small" />}
                  label="City"
                  value={profile.city}
                />
              </Grid>
            </Grid>
          </ProfileSection>
        </Grid>

        {/* SECURITY SETTINGS */}

        <Grid size={{ xs: 12 }}>
          <Card sx={cardSx}>
            <CardContent sx={{ p: { xs: 2.3, md: 3 } }}>
              <SectionHeading
                title="Security & Account Access"
                subtitle="Manage your password and keep your account secure"
                icon={<SecurityRounded />}
              />

              <Divider sx={{ my: 2.5, borderColor: "#EDF1F6" }} />

              <Box
                sx={{
                  display: "flex",
                  flexDirection: { xs: "column", sm: "row" },
                  justifyContent: "space-between",
                  alignItems: { xs: "stretch", sm: "center" },
                  gap: 2.5,
                  p: { xs: 2, md: 2.5 },
                  border: "1px solid #E8EDF4",
                  borderRadius: "12px",
                  bgcolor: "#FBFCFE",
                }}
              >
                <Stack
                  direction="row"
                  spacing={2} sx={{ alignItems: "center" }}
                >
                  <Box
                    sx={{
                      width: 48,
                      height: 48,
                      borderRadius: "12px",
                      bgcolor: "#EEF4FF",
                      color: COLORS.primary,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <FingerprintRounded sx={{ fontSize: 25 }} />
                  </Box>

                  <Box>
                    <Typography
                      sx={{
                        color: COLORS.text,
                        fontWeight: 750,
                        fontSize: "0.95rem",
                      }}
                    >
                      Account Password
                    </Typography>

                    <Typography
                      sx={{
                        color: COLORS.secondary,
                        fontSize: "0.82rem",
                        mt: 0.45,
                      }}
                    >
                      Keep your password strong and up to date.
                    </Typography>
                  </Box>
                </Stack>

                <Button
                  variant="outlined"
                  endIcon={<ArrowForwardRounded />}
                  onClick={handleOpenPasswordDialog}
                  sx={{
                    borderRadius: "9px",
                    px: 2.2,
                    py: 1.1,
                    textTransform: "none",
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                    borderColor: "#CBD5E1",
                    color: COLORS.text,
                    "&:hover": {
                      borderColor: COLORS.primary,
                      bgcolor: COLORS.lightBlue,
                      color: COLORS.primary,
                    },
                  }}
                >
                  Change Password
                </Button>
              </Box>

              <Stack
                direction="row"
                spacing={1}
                sx={{ mt: 2, alignItems: "center"}}
              >
                <LockRounded
                  sx={{ fontSize: 16, color: COLORS.green }}
                />

                <Typography
                  sx={{
                    color: COLORS.secondary,
                    fontSize: "0.78rem",
                  }}
                >
                  Your password is securely managed by your account.
                </Typography>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* EDIT PROFILE DIALOG */}

      <Dialog
        open={editing}
        onClose={handleCancelEdit}
        fullWidth
        maxWidth="sm"
        slotProps={{ paper: {
          sx: {
            borderRadius: "16px",
            overflow: "hidden",
          },
        } }}
      >
        <DialogTitle sx={{ p: 3, pb: 2 }}>
          <Stack
            direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}
          >
            <Box>
              <Typography
                sx={{
                  fontSize: "1.2rem",
                  fontWeight: 800,
                  color: COLORS.text,
                }}
              >
                Edit Profile
              </Typography>

              <Typography
                sx={{
                  fontSize: "0.83rem",
                  color: COLORS.secondary,
                  mt: 0.4,
                }}
              >
                Update your personal information.
              </Typography>
            </Box>

            <IconButton
              onClick={handleCancelEdit}
              disabled={saving}
              sx={{
                bgcolor: "#F1F5F9",
                "&:hover": { bgcolor: "#E2E8F0" },
              }}
            >
              <CloseRounded />
            </IconButton>
          </Stack>
        </DialogTitle>

        <Divider />

        <DialogContent sx={{ p: 3 }}>
          {error && (
            <Alert
              severity="error"
              onClose={() => setError("")}
              sx={{ mb: 2.5, borderRadius: "9px" }}
            >
              {error}
            </Alert>
          )}

          <Alert severity="warning" sx={{ mb: 2.5, borderRadius: "9px" }}>
            Saving profile changes is not working yet: the backend update
            endpoint still requires a picture it cannot receive. This will work
            once the backend is fixed.
          </Alert>

          {/* PROFILE PICTURE */}

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 2.5,
              p: 2,
              mb: 3,
              border: "1px solid #E8EDF4",
              borderRadius: "12px",
              bgcolor: "#FAFBFD",
            }}
          >
            <Box sx={{ position: "relative", flexShrink: 0 }}>
              <Avatar
                src={
                  imagePreview ||
                  (!imageFailed ? imageUrl : undefined)
                }
                onError={() => setImageFailed(true)}
                sx={{
                  width: 82,
                  height: 82,
                  bgcolor: "#DBEAFE",
                  color: COLORS.primaryDark,
                  fontSize: 25,
                  fontWeight: 800,
                }}
              >
                {getInitials(formData.fullName)}
              </Avatar>

              <IconButton
                component="label"
                htmlFor="profile-image-upload"
                disabled={saving}
                sx={{
                  position: "absolute",
                  bottom: -4,
                  right: -4,
                  width: 31,
                  height: 31,
                  bgcolor: COLORS.primary,
                  color: "#FFFFFF",
                  border: "2px solid white",
                  "&:hover": {
                    bgcolor: COLORS.primaryDark,
                  },
                }}
              >
                <AddAPhotoRounded sx={{ fontSize: 15 }} />
              </IconButton>

              <input
                id="profile-image-upload"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                hidden
                onChange={handleImageChange}
              />
            </Box>

            <Box sx={{ minWidth: 0 }}>
              <Typography
                sx={{
                  fontWeight: 750,
                  color: COLORS.text,
                }}
              >
                Profile Picture
              </Typography>

              <Typography
                sx={{
                  fontSize: "0.78rem",
                  color: COLORS.secondary,
                  mt: 0.5,
                }}
              >
                Changing the picture is not available yet.
              </Typography>

              <Button
                component="label"
                htmlFor="profile-image-upload"
                disabled
                size="small"
                sx={{
                  mt: 0.5,
                  px: 0,
                  textTransform: "none",
                  fontWeight: 700,
                }}
              >
                Change picture
              </Button>
            </Box>
          </Box>

          {/* EDITABLE FIELDS */}

          <Stack spacing={2}>
            <TextField
              fullWidth
              label="Full Name"
              name="fullName"
              value={formData.fullName}
              onChange={handleChange}
              required
              sx={fieldSx}
            />

            <TextField
              fullWidth
              label="Phone Number"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              required
              sx={fieldSx}
            />

            <TextField
              select
              fullWidth
              label="Gender"
              name="gender"
              value={formData.gender}
              onChange={handleChange}
              sx={fieldSx}
            >
              <MenuItem value={0}>Male</MenuItem>
              <MenuItem value={1}>Female</MenuItem>
            </TextField>

            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="Governorate"
                  name="gavernate"
                  value={formData.gavernate}
                  onChange={handleChange}
                  required
                  sx={fieldSx}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="City"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  required
                  sx={fieldSx}
                />
              </Grid>
            </Grid>
          </Stack>
        </DialogContent>

        <Divider />

        <DialogActions
          sx={{
            p: 2.5,
            px: 3,
            bgcolor: "#FAFBFD",
          }}
        >
          <Button
            color="inherit"
            onClick={handleCancelEdit}
            disabled={saving}
            sx={{
              textTransform: "none",
              fontWeight: 650,
            }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleSaveProfile}
            disabled={saving}
            startIcon={
              saving ? (
                <CircularProgress size={17} color="inherit" />
              ) : (
                <CheckCircleRounded />
              )
            }
            sx={{
              borderRadius: "9px",
              px: 2.5,
              textTransform: "none",
              fontWeight: 700,
              boxShadow: "none",
            }}
          >
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* CHANGE PASSWORD DIALOG */}

      <Dialog
        open={passwordDialogOpen}
        onClose={handleClosePasswordDialog}
        fullWidth
        maxWidth="sm"
        slotProps={{ paper: {
          sx: {
            borderRadius: "16px",
            overflow: "hidden",
          },
        } }}
      >
        <DialogTitle sx={{ p: 3, pb: 2 }}>
          <Stack
            direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}
          >
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: "11px",
                  bgcolor: COLORS.lightBlue,
                  color: COLORS.primary,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <KeyRounded />
              </Box>

              <Box>
                <Typography
                  sx={{
                    fontSize: "1.15rem",
                    fontWeight: 800,
                    color: COLORS.text,
                  }}
                >
                  Change Password
                </Typography>

                <Typography
                  sx={{
                    fontSize: "0.8rem",
                    color: COLORS.secondary,
                    mt: 0.3,
                  }}
                >
                  Update your account password.
                </Typography>
              </Box>
            </Stack>

            <IconButton
              onClick={handleClosePasswordDialog}
              disabled={passwordLoading}
              sx={{
                bgcolor: "#F1F5F9",
                "&:hover": { bgcolor: "#E2E8F0" },
              }}
            >
              <CloseRounded />
            </IconButton>
          </Stack>
        </DialogTitle>

        <Divider />

        <DialogContent sx={{ p: 3 }}>
          {error && (
            <Alert
              severity="error"
              onClose={() => setError("")}
              sx={{ mb: 2.5, borderRadius: "9px" }}
            >
              {error}
            </Alert>
          )}

          <Box
            sx={{
              p: 2,
              mb: 2.5,
              bgcolor: "#EFF6FF",
              border: "1px solid #DBEAFE",
              borderRadius: "10px",
            }}
          >
            <Stack direction="row" spacing={1.2} sx={{ alignItems: "center" }}>
              <SecurityRounded
                sx={{ color: COLORS.primary, fontSize: 20 }}
              />

              <Typography
                sx={{
                  fontSize: "0.82rem",
                  color: "#1E40AF",
                  fontWeight: 550,
                }}
              >
                Choose a strong password that you don't use elsewhere.
              </Typography>
            </Stack>
          </Box>

          <Stack spacing={2.2}>
            {passwordFields.map((field) => (
              <TextField
                key={field.name}
                fullWidth
                label={field.label}
                name={field.name}
                type={showPasswords[field.key] ? "text" : "password"}
                value={passwordData[field.name]}
                onChange={handlePasswordChange}
                disabled={passwordLoading}
                autoComplete="new-password"
                sx={fieldSx}
                slotProps={{ input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <LockRounded
                        fontSize="small"
                        sx={{ color: "#94A3B8" }}
                      />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={() =>
                          togglePasswordVisibility(field.key)
                        }
                        edge="end"
                        size="small"
                        aria-label={`Toggle ${field.label}`}
                      >
                        {showPasswords[field.key] ? (
                          <VisibilityOffRounded />
                        ) : (
                          <VisibilityRounded />
                        )}
                      </IconButton>
                    </InputAdornment>
                  ),
                } }}
              />
            ))}
          </Stack>

          <Typography
            sx={{
              color: COLORS.secondary,
              fontSize: "0.77rem",
              mt: 2,
            }}
          >
            Your new password must contain at least 6 characters.
          </Typography>
        </DialogContent>

        <Divider />

        <DialogActions
          sx={{
            p: 2.5,
            px: 3,
            bgcolor: "#FAFBFD",
          }}
        >
          <Button
            color="inherit"
            onClick={handleClosePasswordDialog}
            disabled={passwordLoading}
            sx={{
              textTransform: "none",
              fontWeight: 650,
            }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleUpdatePassword}
            disabled={passwordLoading}
            startIcon={
              passwordLoading ? (
                <CircularProgress size={17} color="inherit" />
              ) : (
                <SecurityRounded />
              )
            }
            sx={{
              borderRadius: "9px",
              px: 2.5,
              textTransform: "none",
              fontWeight: 700,
              boxShadow: "none",
            }}
          >
            {passwordLoading ? "Updating..." : "Update Password"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default MemberProfile;