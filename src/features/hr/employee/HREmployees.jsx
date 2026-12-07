import { useState } from "react";

import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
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

import EmployeeCreateForm from "../../../components/common/EmployeeCreateForm";
import PageHeader from "../../../components/common/PageHeader";

const panelStyle = {
  border: "1px solid #E8EDF5",
  borderRadius: 3,
};

// The backend gives HR no way to list, edit or delete employees: the member
// list belongs to the Admin controller. The one thing HR can do for real is
// create an account through the registration form.
export default function HREmployees() {
  const [addDialogOpen, setAddDialogOpen] = useState(false);

  const handleAdd = () => {
    setAddDialogOpen(true);
  };

  const handleCloseAdd = () => {
    setAddDialogOpen(false);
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
        delete employees yet. Adding an employee works: it opens the same
        account form as Register and creates the account for real.
      </Alert>

      <Paper elevation={0} sx={{ ...panelStyle, p: { xs: 2, md: 2.5 } }}>
        <Stack sx={{ mb: 2 }}>
          <Typography sx={{ fontSize: 16, fontWeight: 800 }} color="#17365D">
            Employee Directory
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 0.3, fontSize: 12}}>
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

                  <Typography sx={{ fontSize: 13 }} color="text.secondary">
                    No employee list is available to HR yet.
                  </Typography>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
      <Dialog
        open={addDialogOpen}
        onClose={handleCloseAdd}
        maxWidth="md"
        fullWidth
        slotProps={{ paper: { sx: { borderRadius: 3 } } }}
      >
        <DialogTitle sx={{ color: "#17365D", fontWeight: 700 }}>
          Add Employee
        </DialogTitle>

        <DialogContent dividers>
          <EmployeeCreateForm />
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={handleCloseAdd}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
