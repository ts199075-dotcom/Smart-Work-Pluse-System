import { useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  IconButton,
  InputAdornment,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import {
  CloudUploadOutlined,
  PersonAddAlt1Outlined,
  Visibility,
  VisibilityOff,
} from "@mui/icons-material";

import { useAuth } from "../../contexts/AuthContext";
import { registerUser } from "../../services/authService";

// One employee-creation form for the whole app. Admin and HR open the same
// component (as a dialog or on the /register page), and it always talks to
// POST /api/UserAuth/register.
const ROLE_OPTIONS = {
  admin: [
    { value: "Employee", label: "Employee" },
    { value: "manager", label: "Manager" },
    { value: "Hr", label: "HR" },
    { value: "Finance", label: "Finance" },
  ],
  hr: [{ value: "Employee", label: "Employee" }],
};

const initialForm = {
  fullName: "",
  phone: "",
  email: "",
  password: "",
  confirmPassword: "",
  department: "",
  governorate: "",
  city: "",
  gender: "",
  role: "",
};

export default function EmployeeCreateForm({ onSuccess = null }) {
  const { user } = useAuth();

  const allowedRoles = ROLE_OPTIONS[user?.role] || [];

  const [form, setForm] = useState(initialForm);
  const [image, setImage] = useState(null);

  const fileInputRef = useRef(null);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: "" }));
    setError("");
  };

  const handleImageChange = (event) => {
    const selectedImage = event.target.files?.[0];

    if (!selectedImage) return;

    if (!selectedImage.type.startsWith("image/")) {
      setErrors((previous) => ({
        ...previous,
        image: "Please select a valid image.",
      }));

      return;
    }

    setImage(selectedImage);
    setErrors((previous) => ({ ...previous, image: "" }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!form.fullName.trim()) {
      newErrors.fullName = "Full name is required.";
    }

    if (!form.phone.trim()) {
      newErrors.phone = "Phone number is required.";
    }

    if (!form.email.trim()) {
      newErrors.email = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      newErrors.email = "Enter a valid email address.";
    }

    if (!form.password) {
      newErrors.password = "Password is required.";
    } else if (form.password.length < 6) {
      newErrors.password = "Password must contain at least 6 characters.";
    }

    if (!form.confirmPassword) {
      newErrors.confirmPassword = "Please confirm your password.";
    } else if (form.password !== form.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match.";
    }

    if (!form.department.trim()) {
      newErrors.department = "Department is required.";
    }

    if (!form.governorate.trim()) {
      newErrors.governorate = "Governorate is required.";
    }

    if (!form.city.trim()) {
      newErrors.city = "City is required.";
    }

    if (!form.gender) {
      newErrors.gender = "Please select a gender.";
    }

    if (!form.role) {
      newErrors.role = "Please select a role.";
    }

    if (!image) {
      newErrors.image = "Profile image is required.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!validateForm()) return;

    try {
      setLoading(true);

      const response = await registerUser(form, image);

      // The backend answers 200 with `false` when the account was not created.
      if (response === false) {
        setError(
          "Could not create the account. The email may already be registered."
        );
        return;
      }

      setSuccess(response?.message || "Account created successfully!");

      setForm(initialForm);
      setImage(null);
      setErrors({});
      setShowPassword(false);
      setShowConfirmPassword(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      if (onSuccess) {
        onSuccess(response);
      }
    } catch (submitError) {
      console.error("Registration Error:", submitError);

      setError(
        submitError.message || "Something went wrong during registration."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit}>
      {error && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 3 }}>
          {success}
        </Alert>
      )}

      {/* Personal Information */}
      <Typography fontWeight={700} color="#17365D" fontSize={16} sx={{ mb: 2 }}>
        Personal Information
      </Typography>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" },
          gap: 2.2,
        }}
      >
        <TextField
          label="Full Name"
          name="fullName"
          placeholder="Enter full name"
          value={form.fullName}
          onChange={handleChange}
          error={Boolean(errors.fullName)}
          helperText={errors.fullName}
          fullWidth
        />

        <TextField
          label="Phone Number"
          name="phone"
          placeholder="Enter phone number"
          value={form.phone}
          onChange={handleChange}
          error={Boolean(errors.phone)}
          helperText={errors.phone}
          fullWidth
        />

        <TextField
          label="Email Address"
          name="email"
          type="email"
          placeholder="Enter email address"
          value={form.email}
          onChange={handleChange}
          error={Boolean(errors.email)}
          helperText={errors.email}
          fullWidth
        />

        <TextField
          select
          label="Gender"
          name="gender"
          value={form.gender}
          onChange={handleChange}
          error={Boolean(errors.gender)}
          helperText={errors.gender}
          fullWidth
        >
          <MenuItem value="Male">Male</MenuItem>
          <MenuItem value="Female">Female</MenuItem>
        </TextField>
      </Box>

      {/* Account Information */}
      <Typography
        fontWeight={700}
        color="#17365D"
        fontSize={16}
        sx={{ mt: 3.5, mb: 2 }}
      >
        Account Information
      </Typography>

      <Stack spacing={2.2}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" },
            gap: 2.2,
          }}
        >
          <TextField
            label="Password"
            name="password"
            type={showPassword ? "text" : "password"}
            value={form.password}
            onChange={handleChange}
            error={Boolean(errors.password)}
            helperText={errors.password}
            fullWidth
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    onClick={() => setShowPassword((previous) => !previous)}
                    edge="end"
                  >
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />

          <TextField
            label="Confirm Password"
            name="confirmPassword"
            type={showConfirmPassword ? "text" : "password"}
            value={form.confirmPassword}
            onChange={handleChange}
            error={Boolean(errors.confirmPassword)}
            helperText={errors.confirmPassword}
            fullWidth
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    onClick={() =>
                      setShowConfirmPassword((previous) => !previous)
                    }
                    edge="end"
                  >
                    {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />

          <TextField
            label="Department"
            name="department"
            placeholder="Enter department"
            value={form.department}
            onChange={handleChange}
            error={Boolean(errors.department)}
            helperText={errors.department}
            fullWidth
          />

          <TextField
            select
            label="User Role"
            name="role"
            value={form.role}
            onChange={handleChange}
            error={Boolean(errors.role)}
            helperText={errors.role}
            fullWidth
          >
            <MenuItem value="" sx={{ display: "none" }} />

            {allowedRoles.map((role) => (
              <MenuItem key={role.value} value={role.value}>
                {role.label}
              </MenuItem>
            ))}
          </TextField>
        </Box>
      </Stack>

      {/* Location */}
      <Typography
        fontWeight={700}
        color="#17365D"
        fontSize={16}
        sx={{ mt: 3.5, mb: 2 }}
      >
        Location Information
      </Typography>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" },
          gap: 2.2,
        }}
      >
        <TextField
          label="Governorate"
          name="governorate"
          placeholder="Enter governorate"
          value={form.governorate}
          onChange={handleChange}
          error={Boolean(errors.governorate)}
          helperText={errors.governorate}
          fullWidth
        />

        <TextField
          label="City"
          name="city"
          placeholder="Enter city"
          value={form.city}
          onChange={handleChange}
          error={Boolean(errors.city)}
          helperText={errors.city}
          fullWidth
        />
      </Box>

      {/* Profile Image */}
      <Typography
        fontWeight={700}
        color="#17365D"
        fontSize={16}
        sx={{ mt: 3.5, mb: 2 }}
      >
        Profile Image
      </Typography>

      <Button
        component="label"
        variant="outlined"
        startIcon={<CloudUploadOutlined />}
        fullWidth
        sx={{
          py: 2,
          borderRadius: 2,
          borderStyle: "dashed",
          borderColor: errors.image ? "#D32F2F" : "#CBD5E1",
          color: "#17365D",
          textTransform: "none",
          fontWeight: 600,
        }}
      >
        {image ? image.name : "Upload Profile Image"}

        <input
          ref={fileInputRef}
          type="file"
          hidden
          accept="image/*"
          onChange={handleImageChange}
        />
      </Button>

      {errors.image && (
        <Typography color="error" fontSize={12} sx={{ mt: 0.7 }}>
          {errors.image}
        </Typography>
      )}

      {/* Submit */}
      <Button
        fullWidth
        type="submit"
        variant="contained"
        disabled={loading}
        startIcon={<PersonAddAlt1Outlined />}
        sx={{
          mt: 4,
          py: 1.5,
          borderRadius: 2,
          backgroundColor: "#17365D",
          fontWeight: 600,
          fontSize: 15,
          textTransform: "none",
          "&:hover": {
            backgroundColor: "#102945",
          },
        }}
      >
        {loading ? "Creating Account..." : "Create Account"}
      </Button>
    </Box>
  );
}
