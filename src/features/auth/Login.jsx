import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import {
  Visibility,
  VisibilityOff,
  GridViewRounded,
} from "@mui/icons-material";

import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { brand, surface, text } from "../../theme/tokens";

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      await login(email.trim(), password, rememberMe);

      const destination = location.state?.from?.pathname || "/dashboard";

      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ minHeight: "100vh", display: "flex", backgroundColor: surface.canvas }}>
      {/* Brand panel */}
      <Box
        sx={{
          display: { xs: "none", md: "flex" },
          flexDirection: "column",
          justifyContent: "space-between",
          width: "46%",
          maxWidth: 620,
          backgroundColor: brand.navy,
          color: "#FFFFFF",
          px: 6,
          py: 6,
        }}
      >
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
          <Box
            sx={{
              width: 34,
              height: 34,
              borderRadius: "10px",
              backgroundColor: brand.blue,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <GridViewRounded sx={{ fontSize: 19, color: "#FFFFFF" }} />
          </Box>

          <Typography sx={{ fontSize: 17, fontWeight: 700 }}>
            Smart WorkSpace
          </Typography>
        </Stack>

        <Box>
          <Typography
            component="p"
            sx={{
              fontSize: 40,
              fontWeight: 700,
              lineHeight: 1.15,
              letterSpacing: "-0.02em",
              maxWidth: 420,
            }}
          >
            One workspace for attendance, pay and projects.
          </Typography>

          <Typography
            sx={{
              mt: 2.5,
              fontSize: 15,
              lineHeight: 1.6,
              maxWidth: 420,
              color: text.onNavyMuted,
            }}
          >
            Every person sees the pages, numbers and actions that belong to
            their role, with the company rules applied the same way for
            everyone.
          </Typography>
        </Box>

        <Typography sx={{ fontSize: 12, color: "rgba(255,255,255,0.45)" }}>
          Smart WorkSpace
        </Typography>
      </Box>

      {/* Sign-in panel */}
      <Box
        sx={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          px: { xs: 2, sm: 4 },
          py: { xs: 6, sm: 8 },
        }}
      >
        <Box sx={{ width: "100%", maxWidth: 420 }}>
          <Stack
            direction="row"
            spacing={1.25}
            sx={{ alignItems: "center", mb: { xs: 4, md: 6 }, display: { md: "none" } }}
          >
            <Box
              sx={{
                width: 32,
                height: 32,
                borderRadius: "10px",
                backgroundColor: brand.navy,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <GridViewRounded sx={{ fontSize: 18, color: "#FFFFFF" }} />
            </Box>

            <Typography sx={{ fontSize: 16, fontWeight: 700, color: brand.navy }}>
              Smart WorkSpace
            </Typography>
          </Stack>

          <Typography
            component="h1"
            sx={{
              fontSize: 32,
              fontWeight: 700,
              lineHeight: 1.2,
              letterSpacing: "-0.01em",
              color: brand.navy,
            }}
          >
            Welcome back
          </Typography>

          <Typography sx={{ mt: 1, fontSize: 14, color: text.secondary }}>
            Sign in with your company account.
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mt: 3 }}>
              {error}
            </Alert>
          )}

          <Box
            component="form"
            onSubmit={handleSubmit}
            sx={{
              mt: 3,
              p: { xs: 2.5, sm: 3 },
              backgroundColor: surface.card,
              border: `1px solid ${surface.border}`,
              borderRadius: "14px",
            }}
          >
            <Typography
              sx={{ mb: 0.75, fontSize: 13, fontWeight: 600, color: "#334155" }}
            >
              Work email
            </Typography>

            <TextField
              fullWidth
              type="email"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              sx={{ mb: 2.5 }}
            />

            <Typography
              sx={{ mb: 0.75, fontSize: 13, fontWeight: 600, color: "#334155" }}
            >
              Password
            </Typography>

            <TextField
              fullWidth
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={() => setShowPassword(!showPassword)}
                        edge="end"
                        aria-label="Toggle password visibility"
                        size="small"
                      >
                        {showPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />

            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                mt: 1.5,
                mb: 3,
              }}
            >
              <FormControlLabel
                control={
                  <Checkbox
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    size="small"
                  />
                }
                label={
                  <Typography sx={{ fontSize: 13 }} color="text.secondary">
                    Keep me signed in
                  </Typography>
                }
              />
            </Box>

            <Button
              fullWidth
              type="submit"
              variant="contained"
              size="large"
              disabled={loading || !email.trim() || !password}
            >
              {loading ? "Signing in..." : "Sign in"}
            </Button>
          </Box>

          <Typography
            sx={{
              mt: 5,
              fontSize: 12,
              color: text.muted,
              textAlign: "center",
            }}
          >
            Smart WorkSpace Management System
          </Typography>
        </Box>
      </Box>
    </Box>
  );
};

export default Login;
