
import React, { useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import {
  Add,
  AccountBalanceWallet,
  CardGiftcard,
  Search,
  TrendingDown,
  TrendingUp,
} from "@mui/icons-material";

const initialFines = [
  {
    id: 1,
    employee: "Ahmed Mohamed",
    type: "Late Arrival",
    amount: 250,
    status: "Pending",
    date: "2026-11-20",
  },
  {
    id: 2,
    employee: "Sara Ali",
    type: "Absence",
    amount: 500,
    status: "Paid",
    date: "2026-11-18",
  },
  {
    id: 3,
    employee: "Omar Hassan",
    type: "Policy Violation",
    amount: 150,
    status: "Pending",
    date: "2026-11-15",
  },
  {
    id: 4,
    employee: "Mariam Samir",
    type: "Late Arrival",
    amount: 100,
    status: "Paid",
    date: "2026-11-12",
  },
];

const initialRewards = [
  {
    id: 1,
    employee: "Ahmed Mohamed",
    amount: 1000,
    usedAmount: 300,
    claimed: false,
    date: "2026-11-22",
  },
  {
    id: 2,
    employee: "Sara Ali",
    amount: 750,
    usedAmount: 750,
    claimed: true,
    date: "2026-11-19",
  },
  {
    id: 3,
    employee: "Omar Hassan",
    amount: 500,
    usedAmount: 0,
    claimed: false,
    date: "2026-11-16",
  },
  {
    id: 4,
    employee: "Youssef Adel",
    amount: 1200,
    usedAmount: 400,
    claimed: false,
    date: "2026-11-10",
  },
];

const formatMoney = (amount) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);

const StatCard = ({ title, value, subtitle, icon, color }) => (
  <Card
    elevation={0}
    sx={{
      height: "100%",
      border: "1px solid #E2E8F0",
      borderRadius: 3,
    }}
  >
    <CardContent>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Box>
          <Typography color="text.secondary" variant="body2">
            {title}
          </Typography>
          <Typography variant="h5" fontWeight={800} sx={{ mt: 1 }}>
            {value}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {subtitle}
          </Typography>
        </Box>
        <Box
          sx={{
            width: 46,
            height: 46,
            borderRadius: 2,
            bgcolor: `${color}18`,
            color,
            display: "grid",
            placeItems: "center",
          }}
        >
          {icon}
        </Box>
      </Stack>
    </CardContent>
  </Card>
);

export default function FinanceFinesRewards() {
  const [fines, setFines] = useState(initialFines);
  const [rewards, setRewards] = useState(initialRewards);
  const [search, setSearch] = useState("");
  const [fineStatus, setFineStatus] = useState("All");
  const [activeTab, setActiveTab] = useState("fines");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({
    employee: "",
    amount: "",
    type: "Late Arrival",
  });

  const totalFines = fines.reduce((sum, item) => sum + item.amount, 0);
  const pendingFines = fines
    .filter((item) => item.status === "Pending")
    .reduce((sum, item) => sum + item.amount, 0);

  const totalRewards = rewards.reduce((sum, item) => sum + item.amount, 0);
  const remainingRewards = rewards.reduce(
    (sum, item) => sum + (item.amount - item.usedAmount),
    0
  );

  const filteredFines = useMemo(
    () =>
      fines.filter((item) => {
        const matchesSearch = item.employee
          .toLowerCase()
          .includes(search.toLowerCase());

        const matchesStatus =
          fineStatus === "All" || item.status === fineStatus;

        return matchesSearch && matchesStatus;
      }),
    [fines, search, fineStatus]
  );

  const filteredRewards = useMemo(
    () =>
      rewards.filter((item) =>
        item.employee.toLowerCase().includes(search.toLowerCase())
      ),
    [rewards, search]
  );

  const handleAdd = () => {
    if (!form.employee.trim() || !form.amount || Number(form.amount) <= 0) {
      return;
    }

    const newItem = {
      id: Date.now(),
      employee: form.employee.trim(),
      amount: Number(form.amount),
      date: new Date().toISOString().slice(0, 10),
    };

    if (activeTab === "fines") {
      setFines((prev) => [
        ...prev,
        {
          ...newItem,
          type: form.type,
          status: "Pending",
        },
      ]);
    } else {
      setRewards((prev) => [
        ...prev,
        {
          ...newItem,
          usedAmount: 0,
          claimed: false,
        },
      ]);
    }

    setForm({
      employee: "",
      amount: "",
      type: "Late Arrival",
    });
    setDialogOpen(false);
  };

  const toggleFineStatus = (id) => {
    setFines((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: item.status === "Paid" ? "Pending" : "Paid",
            }
          : item
      )
    );
  };

  const toggleRewardStatus = (id) => {
    setRewards((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, claimed: !item.claimed }
          : item
      )
    );
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: "#F5F7FB", minHeight: "100%" }}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", sm: "center" }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant="h4" fontWeight={800} color="#17365D">
            Fines & Rewards
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            Manage employee fines and reward balances
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setDialogOpen(true)}
          sx={{
            bgcolor: "#17365D",
            borderRadius: 2,
            textTransform: "none",
            px: 2.5,
          }}
        >
          Add {activeTab === "fines" ? "Fine" : "Reward"}
        </Button>
      </Stack>

      <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
        Demo data only. Changes on this page are temporary and are not saved to
        the backend.
      </Alert>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard
            title="Total Fines"
            value={formatMoney(totalFines)}
            subtitle={`${fines.length} fine records`}
            icon={<TrendingDown />}
            color="#DC2626"
          />
        </Grid>

        <Grid item xs={12} sm={6} lg={3}>
          <StatCard
            title="Pending Fines"
            value={formatMoney(pendingFines)}
            subtitle="Awaiting payment"
            icon={<AccountBalanceWallet />}
            color="#F59E0B"
          />
        </Grid>

        <Grid item xs={12} sm={6} lg={3}>
          <StatCard
            title="Total Rewards"
            value={formatMoney(totalRewards)}
            subtitle={`${rewards.length} reward records`}
            icon={<CardGiftcard />}
            color="#2563EB"
          />
        </Grid>

        <Grid item xs={12} sm={6} lg={3}>
          <StatCard
            title="Available Rewards"
            value={formatMoney(remainingRewards)}
            subtitle="Remaining balance"
            icon={<TrendingUp />}
            color="#16A34A"
          />
        </Grid>
      </Grid>

      <Paper
        elevation={0}
        sx={{
          border: "1px solid #E2E8F0",
          borderRadius: 3,
          overflow: "hidden",
        }}
      >
        <Box
          sx={{
            p: 2,
            display: "flex",
            gap: 1,
            borderBottom: "1px solid #E2E8F0",
            flexWrap: "wrap",
          }}
        >
          <Button
            variant={activeTab === "fines" ? "contained" : "text"}
            onClick={() => setActiveTab("fines")}
            sx={{
              textTransform: "none",
              bgcolor: activeTab === "fines" ? "#17365D" : "transparent",
            }}
          >
            Fines
          </Button>

          <Button
            variant={activeTab === "rewards" ? "contained" : "text"}
            onClick={() => setActiveTab("rewards")}
            sx={{
              textTransform: "none",
              bgcolor: activeTab === "rewards" ? "#17365D" : "transparent",
            }}
          >
            Rewards
          </Button>
        </Box>

        <Box sx={{ p: 2 }}>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            sx={{ mb: 2 }}
          >
            <TextField
              size="small"
              fullWidth
              placeholder="Search employee..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              InputProps={{
                startAdornment: (
                  <Search sx={{ color: "text.secondary", mr: 1 }} />
                ),
              }}
            />

            {activeTab === "fines" && (
              <FormControl size="small" sx={{ minWidth: 160 }}>
                <InputLabel>Status</InputLabel>
                <Select
                  value={fineStatus}
                  label="Status"
                  onChange={(e) => setFineStatus(e.target.value)}
                >
                  <MenuItem value="All">All Statuses</MenuItem>
                  <MenuItem value="Pending">Pending</MenuItem>
                  <MenuItem value="Paid">Paid</MenuItem>
                </Select>
              </FormControl>
            )}
          </Stack>

          {activeTab === "fines" ? (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: "#F8FAFC" }}>
                    <TableCell>Employee</TableCell>
                    <TableCell>Fine Type</TableCell>
                    <TableCell>Amount</TableCell>
                    <TableCell>Date</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Action</TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {filteredFines.map((item) => (
                    <TableRow key={item.id} hover>
                      <TableCell>
                        <Typography fontWeight={600}>
                          {item.employee}
                        </Typography>
                      </TableCell>
                      <TableCell>{item.type}</TableCell>
                      <TableCell fontWeight={600}>
                        {formatMoney(item.amount)}
                      </TableCell>
                      <TableCell>{item.date}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={item.status}
                          color={item.status === "Paid" ? "success" : "warning"}
                        />
                      </TableCell>
                      <TableCell align="right">
                        <Button
                          size="small"
                          onClick={() => toggleFineStatus(item.id)}
                          sx={{ textTransform: "none" }}
                        >
                          Mark as {item.status === "Paid" ? "Pending" : "Paid"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}

                  {filteredFines.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} align="center">
                        No fines found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: "#F8FAFC" }}>
                    <TableCell>Employee</TableCell>
                    <TableCell>Total Reward</TableCell>
                    <TableCell>Used Amount</TableCell>
                    <TableCell>Remaining</TableCell>
                    <TableCell>Date</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Action</TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {filteredRewards.map((item) => (
                    <TableRow key={item.id} hover>
                      <TableCell>
                        <Typography fontWeight={600}>
                          {item.employee}
                        </Typography>
                      </TableCell>
                      <TableCell>{formatMoney(item.amount)}</TableCell>
                      <TableCell>{formatMoney(item.usedAmount)}</TableCell>
                      <TableCell>
                        <Typography fontWeight={700} color="success.main">
                          {formatMoney(item.amount - item.usedAmount)}
                        </Typography>
                      </TableCell>
                      <TableCell>{item.date}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={item.claimed ? "Claimed" : "Available"}
                          color={item.claimed ? "success" : "info"}
                        />
                      </TableCell>
                      <TableCell align="right">
                        <Button
                          size="small"
                          onClick={() => toggleRewardStatus(item.id)}
                          sx={{ textTransform: "none" }}
                        >
                          {item.claimed ? "Unclaim" : "Claim"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}

                  {filteredRewards.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} align="center">
                        No rewards found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>
      </Paper>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          Add {activeTab === "fines" ? "Fine" : "Reward"}
        </DialogTitle>

        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              label="Employee Name"
              fullWidth
              value={form.employee}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, employee: e.target.value }))
              }
            />

            <TextField
              label="Amount"
              type="number"
              fullWidth
              value={form.amount}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, amount: e.target.value }))
              }
              inputProps={{ min: 1 }}
            />

            {activeTab === "fines" && (
              <FormControl fullWidth>
                <InputLabel>Fine Type</InputLabel>
                <Select
                  value={form.type}
                  label="Fine Type"
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, type: e.target.value }))
                  }
                >
                  <MenuItem value="Late Arrival">Late Arrival</MenuItem>
                  <MenuItem value="Absence">Absence</MenuItem>
                  <MenuItem value="Policy Violation">Policy Violation</MenuItem>
                  <MenuItem value="Other">Other</MenuItem>
                </Select>
              </FormControl>
            )}
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleAdd}
            disabled={
              !form.employee.trim() ||
              !form.amount ||
              Number(form.amount) <= 0
            }
            sx={{ bgcolor: "#17365D" }}
          >
            Add
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
