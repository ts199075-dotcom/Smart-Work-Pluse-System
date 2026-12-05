import { useMemo, useState } from "react";

import {
  Alert,
  Box,
  Button,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
  InputAdornment,
} from "@mui/material";

import {
  AddRounded,
  CalendarMonthRounded,
  RocketLaunchRounded,
  ScheduleRounded,
  Search,
  TaskAltRounded,
} from "@mui/icons-material";

import StatCard from "../../../components/common/StatCard";

// Sprints are a frontend-only planning feature for now: the backend exposes no
// sprint endpoint, so the list starts empty and nothing on this page is saved.
const initialSprints = [];

const statusOptions = ["All", "Active", "Planned", "Completed"];

function TeamLeaderSprints() {
  const [sprints] = useState(initialSprints);
  const [selectedFilter, setSelectedFilter] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");

  const summary = useMemo(
    () => ({
      total: sprints.length,
      active: sprints.filter((sprint) => sprint.status === "Active").length,
      completed: sprints.filter((sprint) => sprint.status === "Completed")
        .length,
      planned: sprints.filter((sprint) => sprint.status === "Planned").length,
    }),
    [sprints]
  );

  const filteredSprints = useMemo(() => {
    return sprints.filter((sprint) => {
      const matchesFilter =
        selectedFilter === "All" || sprint.status === selectedFilter;

      const matchesSearch = sprint.name
        .toLowerCase()
        .includes(searchTerm.toLowerCase());

      return matchesFilter && matchesSearch;
    });
  }, [sprints, selectedFilter, searchTerm]);

  return (
    <Box>
      <Alert severity="info" sx={{ mb: 3 }}>
        Sprints are planned in the frontend only: the backend has no sprint
        endpoint yet, so this page is empty and nothing here is saved. It will
        show each sprint with its goal, dates, tasks and team members once the
        endpoint exists.
      </Alert>

      {/* Header */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", sm: "center" },
          mb: 4,
        }}
      >
        <Box>
          <Typography variant="h4" fontWeight={700}>
            Sprints
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 0.7 }}>
            Plan, organize and track your team's work cycles.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddRounded />}
          disabled
          title="No sprint endpoint exists yet"
          sx={{ borderRadius: 2, px: 2.5, py: 1.2 }}
        >
          Create Sprint
        </Button>
      </Stack>

      {/* Summary Cards */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, 1fr)",
            lg: "repeat(4, 1fr)",
          },
          gap: 2,
          mb: 3,
        }}
      >
        <StatCard
          title="Total Sprints"
          value={summary.total}
          subtitle="All work cycles"
          icon={<RocketLaunchRounded />}
          color="#2563EB"
          background="#DBEAFE"
        />

        <StatCard
          title="Active Sprints"
          value={summary.active}
          subtitle="Currently running"
          icon={<ScheduleRounded />}
          color="#D97706"
          background="#FEF3C7"
        />

        <StatCard
          title="Completed Sprints"
          value={summary.completed}
          subtitle="Successfully finished"
          icon={<TaskAltRounded />}
          color="#16A34A"
          background="#DCFCE7"
        />

        <StatCard
          title="Planned Sprints"
          value={summary.planned}
          subtitle="Upcoming work cycles"
          icon={<CalendarMonthRounded />}
          color="#7C3AED"
          background="#EDE9FE"
        />
      </Box>

      {/* Filters */}
      <Paper
        elevation={0}
        sx={{
          mb: 3,
          p: 2.5,
          borderRadius: 3,
          border: "1px solid",
          borderColor: "divider",
        }}
      >
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          sx={{ alignItems: { xs: "stretch", sm: "center" } }}
        >
          <TextField
            fullWidth
            size="small"
            placeholder="Search sprints..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              ),
            }}
          />

          <TextField
            select
            size="small"
            label="Status"
            value={selectedFilter}
            onChange={(event) => setSelectedFilter(event.target.value)}
            sx={{ minWidth: 180 }}
          >
            {statusOptions.map((option) => (
              <MenuItem key={option} value={option}>
                {option}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
      </Paper>

      {/* Sprint list */}
      <Paper
        elevation={0}
        sx={{
          p: 6,
          borderRadius: 3,
          border: "1px dashed",
          borderColor: "divider",
          textAlign: "center",
        }}
      >
        <RocketLaunchRounded sx={{ fontSize: 42, color: "text.disabled" }} />

        <Typography fontSize={15} fontWeight={700} sx={{ mt: 1.5 }}>
          No sprints yet
        </Typography>

        <Typography fontSize={13} color="text.secondary" sx={{ mt: 0.5 }}>
          {filteredSprints.length === 0 && sprints.length === 0
            ? "There is no sprint endpoint in the backend yet, so this list stays empty until it exists."
            : "No sprint matches the current filter."}
        </Typography>
      </Paper>
    </Box>
  );
}

export default TeamLeaderSprints;
