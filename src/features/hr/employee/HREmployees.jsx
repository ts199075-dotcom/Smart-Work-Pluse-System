import { useNavigate } from "react-router-dom";

import {
  Alert,
  Box,
  Button,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";

import {
  GroupsOutlined,
  PersonAddAltOutlined,
} from "@mui/icons-material";

import PageHeader from "../../../components/common/PageHeader";

const panelStyle = {
  border: "1px solid #E8EDF5",
  borderRadius: 3,
};

// The backend gives HR no way to list, edit or delete employees: the member
// list belongs to the Admin controller. The one thing HR can do for real is
// create an account through the registration form.
export default function HREmployees() {
  const navigate = useNavigate();

  const handleAdd = () => {
    navigate("/register", { state: { from: { pathname: "/employees" } } });
  };

  return (
    <Box sx={{ pb: 4 }}>
      <PageHeader
        title="Employees"
        subtitle="Create employee accounts and review your workforce."
        action={
          <Button
            variant="contained"
            startIcon={<PersonAddAltOutlined />}
            onClick={handleAdd}
            sx={{ borderRadius: 2, textTransform: "none", fontWeight: 700 }}
          >
            Add Employee
          </Button>
        }
      />

      <Alert severity="info" sx={{ mb: 3, borderRadius: 2, alignItems: "center" }}>
        Preview only: the backend has no endpoint that lets HR list, edit or
        delete employees yet. Adding an employee works and uses the real
        registration form.
      </Alert>

      <Paper elevation={0} sx={{ ...panelStyle, p: { xs: 2, md: 2.5 } }}>
        <Stack sx={{ mb: 2 }}>
          <Typography fontSize={16} fontWeight={800} color="#17365D">
            Employee Directory
          </Typography>

          <Typography fontSize={12} color="text.secondary" sx={{ mt: 0.3 }}>
            The directory will fill in once the backend exposes the member list
            to HR.
          </Typography>
        </Stack>

        <TableContainer sx={{ overflowX: "auto" }}>
          <Table sx={{ minWidth: 720 }}>
            <TableHead>
              <TableRow sx={{ bgcolor: "#F8FAFC" }}>
                {["Employee", "Department", "Role", "Status"].map((heading) => (
                  <TableCell
                    key={heading}
                    sx={{
                      fontWeight: 700,
                      fontSize: 12,
                      color: "#64748B",
                      borderBottom: "none",
                      py: 1.8,
                    }}
                  >
                    {heading}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>

            <TableBody>
              <TableRow>
                <TableCell colSpan={4} align="center" sx={{ py: 6 }}>
                  <GroupsOutlined
                    sx={{ fontSize: 35, color: "#CBD5E1", mb: 1 }}
                  />

                  <Typography fontSize={13} color="text.secondary">
                    No employee list is available to HR yet.
                  </Typography>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  );
}
