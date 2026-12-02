import { useEffect, useState } from "react";

import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import {
  PersonRounded,
  EmailRounded,
  PhoneRounded,
  BusinessRounded,
  LocationCityRounded,
  BadgeRounded,
  PaymentsRounded,
  WcRounded,
  SupervisorAccountRounded,
  EditRounded,
  SaveRounded,
  CloseRounded,
  PhotoCameraRounded,
  LocationOnRounded,
  WorkRounded,
  AccountCircleRounded,
} from "@mui/icons-material";

import {
  getMyProfile,
  updateMyProfile,
} from "../../../services/profileService";

import { useAuth } from "../../../contexts/AuthContext";

const cardStyle = {
  height: "100%",
  borderRadius: 3,
  border: "1px solid",
  borderColor: "divider",
  boxShadow: "0 4px 20px rgba(0,0,0,0.035)",
};

const sectionTitleStyle = {
  fontWeight: 700,
  fontSize: "1.05rem",
};

function MemberProfile() {
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    gender: 0,
    gavernate: "",
    city: "",
    image: null,
  });

  const [imagePreview, setImagePreview] = useState("");

  const getValue = (value) => {
    if (value === null || value === undefined || value === "") {
      return "Not available";
    }

    return value;
  };

  const getInitials = (name) => {
    if (!name || typeof name !== "string") return "U";

    return name
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  };

  const getRoleLabel = (role) => {
    const roles = {
      admin: "Admin",
      member: "Employee",
      "team-leader": "Manager",
      hr: "HR",
      finance: "Finance",
    };

    return roles[role] || role || "User";
  };

  const getGenderLabel = (gender) => {
    if (gender === 0 || gender === "0") return "Male";
    if (gender === 1 || gender === "1") return "Female";

    return getValue(gender);
  };

  const normalizeProfile = (data) => {
    const result = data?.data ?? data?.Data ?? data;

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
  };

  const setProfileForm = (data) => {
    setFormData({
      fullName: data.fullName,
      phone: data.phone === "Not available" ? "" : data.phone,
      gender: Number(data.gender),
      gavernate: data.gavernate,
      city: data.city,
      image: null,
    });

    setImagePreview("");
  };

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getMyProfile();
      const data = normalizeProfile(response);

      setProfile(data);
      setProfileForm(data);
    } catch (err) {
      console.error("Profile fetch error:", err);
      setError(err.message || "Failed to load profile information.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const fetchProfile = async () => {
      try {
        setError("");

        const response = await getMyProfile();

        if (!isMounted) return;

        const data = normalizeProfile(response);

        setProfile(data);
        setProfileForm(data);
      } catch (err) {
        if (!isMounted) return;

        console.error("Profile fetch error:", err);
        setError(err.message || "Failed to load profile information.");
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleEdit = () => {
    setSuccess("");
    setError("");
    setProfileForm(profile);
    setEditing(true);
  };

  const handleCancel = () => {
    setEditing(false);
    setError("");
    setProfileForm(profile);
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
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must not exceed 5 MB.");
      return;
    }

    setError("");

    setFormData((previous) => ({
      ...previous,
      image: file,
    }));

    setImagePreview(URL.createObjectURL(file));
  };

  const handleSave = async () => {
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

      await updateMyProfile(formData);
      await loadProfile();

      setEditing(false);
      setSuccess("Your profile has been updated successfully.");
    } catch (err) {
      console.error("Profile update error:", err);
      setError(err.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const fullName = profile?.fullName;
  const email = profile?.email;
  const phone = profile?.phone;
  const department = profile?.department;
  const city = profile?.city;
  const governorate = profile?.gavernate;
  const gender = profile?.gender;
  const basicSalary = profile?.basicSalary;
  const managerId = profile?.managerId;

  // Image display will be configured later.
  const imageUrl = "";

  const InfoItem = ({ icon, label, value, children }) => (
    <Box>
      <Stack direction="row" spacing={1} alignItems="center" mb={1}>
        <Box
          sx={{
            width: 34,
            height: 34,
            borderRadius: 2,
            bgcolor: "primary.50",
            color: "primary.main",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {icon}
        </Box>

        <Typography variant="body2" color="text.secondary" fontWeight={500}>
          {label}
        </Typography>
      </Stack>

      {children || (
        <Typography
          fontWeight={600}
          sx={{
            pl: 0.5,
            overflowWrap: "anywhere",
          }}
        >
          {getValue(value)}
        </Typography>
      )}
    </Box>
  );

  const renderEditableField = (field) => {
    if (!editing || !field.editable) {
      return (
        <Typography
          fontWeight={600}
          sx={{ pl: 0.5, overflowWrap: "anywhere" }}
        >
          {getValue(field.value)}
        </Typography>
      );
    }

    if (field.name === "gender") {
      return (
        <TextField
          select
          fullWidth
          size="small"
          name="gender"
          value={formData.gender}
          onChange={handleChange}
        >
          <MenuItem value={0}>Male</MenuItem>
          <MenuItem value={1}>Female</MenuItem>
        </TextField>
      );
    }

    return (
      <TextField
        fullWidth
        size="small"
        name={field.name}
        value={formData[field.name]}
        onChange={handleChange}
        inputProps={{
          maxLength: field.name === "fullName" ? 100 : 200,
        }}
      />
    );
  };

  const personalFields = [
    {
      label: "Full Name",
      value: fullName,
      name: "fullName",
      icon: <PersonRounded fontSize="small" />,
      editable: true,
    },
    {
      label: "Email Address",
      value: email,
      icon: <EmailRounded fontSize="small" />,
      editable: false,
    },
    {
      label: "Phone Number",
      value: phone,
      name: "phone",
      icon: <PhoneRounded fontSize="small" />,
      editable: true,
    },
    {
      label: "Gender",
      value: getGenderLabel(gender),
      name: "gender",
      icon: <WcRounded fontSize="small" />,
      editable: true,
    },
  ];

  const employmentFields = [
    {
      label: "Department",
      value: department,
      icon: <BusinessRounded fontSize="small" />,
    },
    {
      label: "Basic Salary",
      value:
        basicSalary !== null && basicSalary !== undefined
          ? `${Number(basicSalary).toLocaleString("en-US")} EGP`
          : "Not available",
      icon: <PaymentsRounded fontSize="small" />,
    },
    {
      label: "Manager ID",
      value: managerId,
      icon: <SupervisorAccountRounded fontSize="small" />,
    },
  ];

  const locationFields = [
    {
      label: "Governorate",
      value: governorate,
      name: "gavernate",
      icon: <LocationCityRounded fontSize="small" />,
      editable: true,
    },
    {
      label: "City",
      value: city,
      name: "city",
      icon: <LocationOnRounded fontSize="small" />,
      editable: true,
    },
  ];

  if (loading && !profile) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="400px"
      >
        <CircularProgress />
      </Box>
    );
  }

  if (error && !profile) {
    return (
      <Box p={3}>
        <Alert severity="error">{error}</Alert>

        <Button onClick={loadProfile} sx={{ mt: 2 }}>
          Retry
        </Button>
      </Box>
    );
  }

  if (!profile) {
    return (
      <Box p={3}>
        <Alert severity="warning">
          Profile information not found.
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ pb: 4 }}>
      {/* Page Heading */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={2}
        mb={3}
      >
        <Box>
          <Typography
            variant="h4"
            fontWeight={800}
            letterSpacing="-0.7px"
          >
            My Profile
          </Typography>

          <Typography color="text.secondary" mt={0.7}>
            Manage your personal information and account details.
          </Typography>
        </Box>

        {!editing ? (
          <Button
            variant="contained"
            startIcon={<EditRounded />}
            onClick={handleEdit}
            sx={{
              px: 3,
              py: 1.1,
              borderRadius: 2,
              textTransform: "none",
              fontWeight: 700,
              boxShadow: "none",
            }}
          >
            Edit Profile
          </Button>
        ) : (
          <Stack direction="row" spacing={1}>
            <Button
              variant="outlined"
              color="inherit"
              startIcon={<CloseRounded />}
              onClick={handleCancel}
              disabled={saving}
              sx={{
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 600,
              }}
            >
              Cancel
            </Button>

            <Button
              variant="contained"
              startIcon={
                saving ? (
                  <CircularProgress size={17} color="inherit" />
                ) : (
                  <SaveRounded />
                )
              }
              onClick={handleSave}
              disabled={saving}
              sx={{
                borderRadius: 2,
                px: 2.5,
                textTransform: "none",
                fontWeight: 700,
                boxShadow: "none",
              }}
            >
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </Stack>
        )}
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2, borderRadius: 2 }}>
          {success}
        </Alert>
      )}

      {/* Profile Banner */}
      <Card
        sx={{
          borderRadius: 4,
          mb: 3,
          overflow: "hidden",
          border: "1px solid",
          borderColor: "divider",
          boxShadow: "0 5px 25px rgba(0,0,0,0.045)",
        }}
      >
        <Box
          sx={{
            height: { xs: 115, sm: 145 },
            background:
              "linear-gradient(115deg, #123B70 0%, #1769AA 55%, #42A5F5 100%)",
            position: "relative",
            "&::after": {
              content: '""',
              position: "absolute",
              width: 240,
              height: 240,
              borderRadius: "50%",
              border: "35px solid rgba(255,255,255,0.07)",
              right: { xs: -90, sm: 80 },
              top: -125,
            },
          }}
        />

        <CardContent sx={{ px: { xs: 2, sm: 4 }, pb: 3 }}>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            alignItems={{ xs: "center", sm: "flex-end" }}
            spacing={2.5}
            sx={{ mt: { xs: -6, sm: -7 } }}
          >
            <Box sx={{ position: "relative", zIndex: 1 }}>
              <Avatar
                src={imagePreview || imageUrl}
                sx={{
                  width: 122,
                  height: 122,
                  fontSize: 38,
                  fontWeight: 800,
                  bgcolor: "#164B83",
                  border: "5px solid",
                  borderColor: "background.paper",
                  boxShadow: "0 4px 15px rgba(0,0,0,0.12)",
                }}
              >
                {getInitials(fullName)}
              </Avatar>

              {editing && (
                <>
                  <input
                    accept="image/*"
                    id="profile-image-input"
                    type="file"
                    hidden
                    onChange={handleImageChange}
                  />

                  <Button
                    component="label"
                    htmlFor="profile-image-input"
                    size="small"
                    variant="contained"
                    sx={{
                      position: "absolute",
                      bottom: 3,
                      right: 3,
                      minWidth: 0,
                      width: 35,
                      height: 35,
                      borderRadius: "50%",
                      p: 0,
                    }}
                  >
                    <PhotoCameraRounded fontSize="small" />
                  </Button>
                </>
              )}
            </Box>

            <Box
              flex={1}
              textAlign={{ xs: "center", sm: "left" }}
              pb={1}
              minWidth={0}
            >
              <Typography
                variant="h5"
                fontWeight={800}
                sx={{ overflowWrap: "anywhere" }}
              >
                {getValue(fullName)}
              </Typography>

              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
                justifyContent={{ xs: "center", sm: "flex-start" }}
                mt={0.7}
              >
                <WorkRounded
                  sx={{ fontSize: 17, color: "text.secondary" }}
                />

                <Typography color="text.secondary" fontWeight={500}>
                  {getValue(department)}
                </Typography>
              </Stack>
            </Box>

            <Box pb={{ xs: 0, sm: 1 }}>
              <Chip
                icon={<BadgeRounded />}
                label={getRoleLabel(user?.role)}
                color="primary"
                sx={{
                  fontWeight: 700,
                  borderRadius: 2,
                  px: 0.5,
                }}
              />
            </Box>
          </Stack>
        </CardContent>
      </Card>

      {/* Main Information */}
      <Grid container spacing={3}>
        {/* Personal Information */}
        <Grid item xs={12} lg={7}>
          <Card sx={cardStyle}>
            <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
              <Stack
                direction="row"
                alignItems="center"
                spacing={1.5}
                mb={1}
              >
                <Box
                  sx={{
                    width: 42,
                    height: 42,
                    borderRadius: 2,
                    bgcolor: "primary.50",
                    color: "primary.main",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <AccountCircleRounded />
                </Box>

                <Box>
                  <Typography sx={sectionTitleStyle}>
                    Personal Information
                  </Typography>

                  <Typography variant="caption" color="text.secondary">
                    Your personal and contact details
                  </Typography>
                </Box>
              </Stack>

              <Divider sx={{ my: 2.5 }} />

              <Grid container spacing={3}>
                {personalFields.map((field) => (
                  <Grid item xs={12} sm={6} key={field.label}>
                    <InfoItem
                      icon={field.icon}
                      label={field.label}
                    >
                      {renderEditableField(field)}
                    </InfoItem>
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Employment Information */}
        <Grid item xs={12} lg={5}>
          <Card sx={cardStyle}>
            <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
              <Stack
                direction="row"
                alignItems="center"
                spacing={1.5}
                mb={1}
              >
                <Box
                  sx={{
                    width: 42,
                    height: 42,
                    borderRadius: 2,
                    bgcolor: "success.50",
                    color: "success.main",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <WorkRounded />
                </Box>

                <Box>
                  <Typography sx={sectionTitleStyle}>
                    Employment Details
                  </Typography>

                  <Typography variant="caption" color="text.secondary">
                    Your current work information
                  </Typography>
                </Box>
              </Stack>

              <Divider sx={{ my: 2.5 }} />

              <Stack spacing={3}>
                {employmentFields.map((field) => (
                  <InfoItem
                    key={field.label}
                    icon={field.icon}
                    label={field.label}
                    value={field.value}
                  />
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* Location Information */}
        <Grid item xs={12}>
          <Card sx={cardStyle}>
            <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
              <Stack
                direction="row"
                alignItems="center"
                spacing={1.5}
                mb={1}
              >
                <Box
                  sx={{
                    width: 42,
                    height: 42,
                    borderRadius: 2,
                    bgcolor: "warning.50",
                    color: "warning.dark",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <LocationOnRounded />
                </Box>

                <Box>
                  <Typography sx={sectionTitleStyle}>
                    Location Information
                  </Typography>

                  <Typography variant="caption" color="text.secondary">
                    Your registered address
                  </Typography>
                </Box>
              </Stack>

              <Divider sx={{ my: 2.5 }} />

              <Grid container spacing={3}>
                {locationFields.map((field) => (
                  <Grid item xs={12} sm={6} key={field.label}>
                    <InfoItem
                      icon={field.icon}
                      label={field.label}
                    >
                      {renderEditableField(field)}
                    </InfoItem>
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

export default MemberProfile;