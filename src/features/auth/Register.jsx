import {
  Avatar,
  Box,
  Button,
  Container,
  Divider,
  Paper,
  Typography,
} from "@mui/material";

import { ArrowBack, Business } from "@mui/icons-material";

import { useLocation, useNavigate } from "react-router-dom";

import EmployeeCreateForm from "../../components/common/EmployeeCreateForm";

// The /register page is a thin wrapper around the shared employee-creation
// form, the same one Admin and HR open from their screens.
const Register = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const handleBack = () => {
    if (location.state?.from?.pathname) {
      navigate(-1);
      return;
    }

    navigate("/dashboard");
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        backgroundColor: "#F5F7FB",
        px: 2,
        py: 4,
      }}
    >
      <Container maxWidth="md">
        <Button
          startIcon={<ArrowBack />}
          onClick={handleBack}
          sx={{
            mb: 2,
            color: "#17365D",
            fontWeight: 600,
            textTransform: "none",
          }}
        >
          Back
        </Button>

        <Paper
          elevation={0}
          sx={{
            p: { xs: 3, sm: 4, md: 5 },
            borderRadius: 3,
            border: "1px solid #E2E8F0",
            boxShadow: "0 12px 40px rgba(23, 54, 93, 0.07)",
          }}
        >
          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              mb: 2.5,
            }}
          >
            <Avatar
              variant="rounded"
              sx={{
                width: 56,
                height: 56,
                borderRadius: 2,
                backgroundColor: "#17365D",
              }}
            >
              <Business sx={{ fontSize: 32 }} />
            </Avatar>
          </Box>

          <Box textAlign="center" mb={3}>
            <Typography
              variant="h4"
              sx={{
                color: "#17365D",
                fontWeight: 700,
                mb: 1,
              }}
            >
              Create New Account
            </Typography>

            <Typography variant="body2" color="text.secondary">
              Add a new member to your Smart WorkSpace.
            </Typography>
          </Box>

          <Divider sx={{ mb: 3 }} />

          <EmployeeCreateForm />

          <Typography
            variant="caption"
            color="text.secondary"
            textAlign="center"
            display="block"
            sx={{ mt: 3 }}
          >
            Smart WorkSpace Management System
          </Typography>
        </Paper>
      </Container>
    </Box>
  );
};

export default Register;
