import { useCallback, useEffect, useState } from "react";

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Snackbar,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";

import {
  AddRounded,
  DeleteOutlineRounded,
  EditRounded,
} from "@mui/icons-material";

import PageHeader from "../../../components/common/PageHeader";
import companySettingService, {
  fromTimeSpan,
  toTimeSpan,
} from "../../../services/companySettingService";
import { formatCurrency } from "../../../utils/formatters";

// Mirrors CompanySettingRequest on the backend, field for field.
const emptySettings = {
  workStartTime: "08:00",
  workEndTime: "17:00",
  blueWindowMinutes: 60,
  greenCardsPerEarlyArrival: 1,
  blueCardsPerLateArrival: 1,
  blackCardsPerLateArrival: 1,
  blackCardsPerAbsence: 3,
  monthlyApprovedLeaveDays: 3,
  greenForReward: 65,
  blueForFine: 60,
  blackForFine: 30,
  rewardAmount: 700,
  blueFineAmount: 1000,
  blackFineAmount: 1500,
  requireFinePaymentBeforeCheckIn: true,
  enableOvertime: true,
  overtimeMultiplier: 1.5,
  holidayOvertimeMultiplier: 2,
  overtimeBaseRatePerHour: 0,
  workingHoursPerDay: 8,
  maxOvertimeMinutes: 240,
};

// The summary and the edit form share these groups, so the page looks the same
// before and after pressing Edit.
const sections = [
  {
    title: "Attendance",
    subtitle:
      "Official work hours and the grace window before a late arrival becomes a blue card.",
    fields: [
      { key: "workStartTime", label: "Work start time", type: "time" },
      { key: "workEndTime", label: "Work end time", type: "time" },
      { key: "blueWindowMinutes", label: "Blue window", type: "minutes" },
      { key: "workingHoursPerDay", label: "Working hours per day", type: "hours" },
      {
        key: "monthlyApprovedLeaveDays",
        label: "Approved leave days / month",
        type: "days",
      },
    ],
  },
  {
    title: "Cards per event",
    subtitle: "How many cards each attendance event issues.",
    fields: [
      {
        key: "greenCardsPerEarlyArrival",
        label: "Green per early arrival",
        type: "cards",
      },
      {
        key: "blueCardsPerLateArrival",
        label: "Blue per late arrival",
        type: "cards",
      },
      {
        key: "blackCardsPerLateArrival",
        label: "Black per very late arrival",
        type: "cards",
      },
      { key: "blackCardsPerAbsence", label: "Black per absence", type: "cards" },
    ],
  },
  {
    title: "Rewards and fines",
    subtitle: "Card counts that trigger a reward or a fine, and the amounts.",
    fields: [
      { key: "greenForReward", label: "Green cards for reward", type: "cards" },
      { key: "blueForFine", label: "Blue cards for fine", type: "cards" },
      { key: "blackForFine", label: "Black cards for fine", type: "cards" },
      { key: "rewardAmount", label: "Reward amount", type: "money" },
      { key: "blueFineAmount", label: "Blue fine amount", type: "money" },
      { key: "blackFineAmount", label: "Black fine amount", type: "money" },
      {
        key: "requireFinePaymentBeforeCheckIn",
        label: "Block check-in until unpaid fines are paid",
        type: "boolean",
        wide: true,
      },
    ],
  },
  {
    title: "Overtime",
    subtitle: "Whether overtime is enabled and how it is paid.",
    fields: [
      {
        key: "enableOvertime",
        label: "Overtime",
        type: "boolean",
        wide: true,
      },
      { key: "overtimeMultiplier", label: "Overtime multiplier", type: "multiplier" },
      {
        key: "holidayOvertimeMultiplier",
        label: "Holiday overtime multiplier",
        type: "multiplier",
      },
      {
        key: "overtimeBaseRatePerHour",
        label: "Base rate per hour",
        type: "money",
      },
      { key: "maxOvertimeMinutes", label: "Max overtime", type: "minutes" },
    ],
  },
];

const toForm = (record) => ({
  workStartTime: fromTimeSpan(record.workStartTime),
  workEndTime: fromTimeSpan(record.workEndTime),
  blueWindowMinutes: record.blueWindowMinutes ?? 0,
  greenCardsPerEarlyArrival: record.greenCardsPerEarlyArrival ?? 0,
  blueCardsPerLateArrival: record.blueCardsPerLateArrival ?? 0,
  blackCardsPerLateArrival: record.blackCardsPerLateArrival ?? 0,
  blackCardsPerAbsence: record.blackCardsPerAbsence ?? 0,
  monthlyApprovedLeaveDays: record.monthlyApprovedLeaveDays ?? 0,
  greenForReward: record.greenForReward ?? 0,
  blueForFine: record.blueForFine ?? 0,
  blackForFine: record.blackForFine ?? 0,
  rewardAmount: record.rewardAmount ?? 0,
  blueFineAmount: record.blueFineAmount ?? 0,
  blackFineAmount: record.blackFineAmount ?? 0,
  requireFinePaymentBeforeCheckIn:
    record.requireFinePaymentBeforeCheckIn ?? true,
  enableOvertime: record.enableOvertime ?? false,
  overtimeMultiplier: record.overtimeMultiplier ?? 1,
  holidayOvertimeMultiplier: record.holidayOvertimeMultiplier ?? 1,
  overtimeBaseRatePerHour: record.overtimeBaseRatePerHour ?? 0,
  workingHoursPerDay: record.workingHoursPerDay ?? 8,
  maxOvertimeMinutes: record.maxOvertimeMinutes ?? 0,
});

const toRequest = (form) => ({
  workStartTime: toTimeSpan(form.workStartTime),
  workEndTime: toTimeSpan(form.workEndTime),
  blueWindowMinutes: Number(form.blueWindowMinutes) || 0,
  greenCardsPerEarlyArrival: Number(form.greenCardsPerEarlyArrival) || 0,
  blueCardsPerLateArrival: Number(form.blueCardsPerLateArrival) || 0,
  blackCardsPerLateArrival: Number(form.blackCardsPerLateArrival) || 0,
  blackCardsPerAbsence: Number(form.blackCardsPerAbsence) || 0,
  monthlyApprovedLeaveDays: Number(form.monthlyApprovedLeaveDays) || 0,
  greenForReward: Number(form.greenForReward) || 0,
  blueForFine: Number(form.blueForFine) || 0,
  blackForFine: Number(form.blackForFine) || 0,
  rewardAmount: Number(form.rewardAmount) || 0,
  blueFineAmount: Number(form.blueFineAmount) || 0,
  blackFineAmount: Number(form.blackFineAmount) || 0,
  requireFinePaymentBeforeCheckIn: Boolean(
    form.requireFinePaymentBeforeCheckIn
  ),
  enableOvertime: Boolean(form.enableOvertime),
  overtimeMultiplier: Number(form.overtimeMultiplier) || 0,
  holidayOvertimeMultiplier: Number(form.holidayOvertimeMultiplier) || 0,
  overtimeBaseRatePerHour: Number(form.overtimeBaseRatePerHour) || 0,
  workingHoursPerDay: Number(form.workingHoursPerDay) || 0,
  maxOvertimeMinutes: Number(form.maxOvertimeMinutes) || 0,
});

// Read-only value for one field, formatted by its type.
const renderValue = (field, record) => {
  const raw = record[field.key];

  switch (field.type) {
    case "time":
      return fromTimeSpan(raw) || "—";

    case "minutes":
      return raw === null || raw === undefined ? "—" : `${raw} minutes`;

    case "hours":
      return raw === null || raw === undefined ? "—" : `${raw} hours`;

    case "days":
      return raw === null || raw === undefined ? "—" : `${raw} days`;

    case "cards":
      return raw === null || raw === undefined
        ? "—"
        : `${raw} ${Number(raw) === 1 ? "card" : "cards"}`;

    case "money":
      return formatCurrency(raw);

    case "multiplier":
      return raw === null || raw === undefined ? "—" : `${raw}×`;

    case "boolean":
      return (
        <Chip
          size="small"
          label={raw ? "Yes" : "No"}
          color={raw ? "success" : "default"}
          variant={raw ? "filled" : "outlined"}
          sx={{ fontWeight: 600, height: 22 }}
        />
      );

    default:
      return raw === null || raw === undefined || raw === "" ? "—" : String(raw);
  }
};

const summaryGrid = {
  display: "grid",
  gridTemplateColumns: {
    xs: "1fr",
    sm: "repeat(2, 1fr)",
    md: "repeat(3, 1fr)",
  },
  gap: 2.5,
};

function SettingsCard({ title, subtitle, children }) {
  return (
    <Card
      elevation={0}
      sx={{
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 3,
        mb: 3,
      }}
    >
      <CardContent>
        <Typography variant="h6" fontWeight={700}>
          {title}
        </Typography>

        <Typography variant="body2" color="text.secondary" mb={2.5}>
          {subtitle}
        </Typography>

        <Box sx={{ pt: 1.5 }}>{children}</Box>
      </CardContent>
    </Card>
  );
}

function SettingsSummary({ record }) {
  return (
    <>
      {sections.map((section) => (
        <SettingsCard
          key={section.title}
          title={section.title}
          subtitle={section.subtitle}
        >
          <Box sx={summaryGrid}>
            {section.fields.map((field) => (
              <Box
                key={field.key}
                sx={field.wide ? { gridColumn: { sm: "1 / -1" } } : undefined}
              >
                <Typography
                  fontSize={11}
                  fontWeight={700}
                  color="text.secondary"
                  letterSpacing={0.4}
                  textTransform="uppercase"
                  mb={0.6}
                >
                  {field.label}
                </Typography>

                <Box fontSize={14} fontWeight={600} color="#172B4D">
                  {renderValue(field, record)}
                </Box>
              </Box>
            ))}
          </Box>
        </SettingsCard>
      ))}
    </>
  );
}

function SettingsForm({ form, handleChange }) {
  const numberField = (label, field, { step = 1 } = {}) => (
    <TextField
      fullWidth
      size="small"
      type="number"
      label={label}
      value={form[field]}
      onChange={(e) => handleChange(field, e.target.value)}
      slotProps={{ htmlInput: { step, min: 0 } }}
    />
  );

  const timeField = (label, field) => (
    <TextField
      fullWidth
      size="small"
      type="time"
      label={label}
      value={form[field]}
      onChange={(e) => handleChange(field, e.target.value)}
      slotProps={{ inputLabel: { shrink: true } }}
    />
  );

  const switchField = (label, field) => (
    <FormControlLabel
      control={
        <Switch
          checked={Boolean(form[field])}
          onChange={(e) => handleChange(field, e.target.checked)}
        />
      }
      label={<Typography fontSize={14}>{label}</Typography>}
    />
  );

  return (
    <>
      {sections.map((section) => (
        <SettingsCard
          key={section.title}
          title={section.title}
          subtitle={section.subtitle}
        >
          <Box sx={summaryGrid}>
            {section.fields.map((field) => (
              <Box
                key={field.key}
                sx={field.wide ? { gridColumn: { sm: "1 / -1" } } : undefined}
              >
                {field.type === "boolean"
                  ? switchField(field.label, field.key)
                  : field.type === "time"
                    ? timeField(field.label, field.key)
                    : field.type === "multiplier"
                      ? numberField(field.label, field.key, { step: 0.1 })
                      : numberField(field.label, field.key)}
              </Box>
            ))}
          </Box>
        </SettingsCard>
      ))}
    </>
  );
}

export default function CompanySettings() {
  const [records, setRecords] = useState([]);
  const [record, setRecord] = useState(null);
  const [form, setForm] = useState(emptySettings);
  const [mode, setMode] = useState("view");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const loadSettings = useCallback(async () => {
    setLoading(true);

    try {
      const list = await companySettingService.getAll();

      // The rest of the app reads the settings row with Id = 1, so this page
      // works with the row with the lowest id instead of whichever row the
      // list happens to return first.
      const sorted = [...list].sort(
        (left, right) =>
          Number(left.id ?? left.Id ?? 0) - Number(right.id ?? right.Id ?? 0)
      );

      const first = sorted[0] || null;
      const firstId = first ? first.id ?? first.Id ?? null : null;

      setRecords(sorted);

      if (!firstId) {
        setRecord(null);
        setForm(emptySettings);
        setError("");
        return;
      }

      // The single-row endpoint is the authoritative read for the row being
      // shown; if it fails, the list already returned the same fields.
      let single = null;

      try {
        single = await companySettingService.getById(firstId);
      } catch {
        single = null;
      }

      const resolved =
        single && typeof single === "object" ? { ...first, ...single } : first;

      setRecord(resolved);
      setForm(toForm(resolved));
      setError("");
    } catch (loadError) {
      setRecord(null);
      setError(loadError.message || "Failed to load the company settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadSettings();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadSettings]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const startEdit = () => {
    if (!record) return;

    setForm(toForm(record));
    setMode("edit");
  };

  const startCreate = () => {
    setForm(emptySettings);
    setMode("create");
  };

  const cancelForm = () => {
    setForm(record ? toForm(record) : emptySettings);
    setMode("view");
  };

  const handleSave = async () => {
    setSaving(true);

    try {
      const recordId = record?.id ?? record?.Id ?? null;

      if (mode === "edit" && recordId) {
        await companySettingService.update(recordId, toRequest(form));
      } else {
        await companySettingService.create(toRequest(form));
      }

      setMode("view");
      setSnackbar({
        open: true,
        message: "Company settings saved.",
        severity: "success",
      });

      await loadSettings();
    } catch (saveError) {
      setSnackbar({
        open: true,
        message: saveError.message || "Failed to save the company settings.",
        severity: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    const recordId = record?.id ?? record?.Id ?? null;

    if (!recordId) return;

    setDeleting(true);

    try {
      await companySettingService.remove(recordId);
      setDeleteOpen(false);
      setMode("view");
      setSnackbar({
        open: true,
        message: "Company settings deleted.",
        severity: "success",
      });

      await loadSettings();
    } catch (deleteError) {
      setDeleteOpen(false);
      setSnackbar({
        open: true,
        message:
          deleteError.message || "Failed to delete the company settings.",
        severity: "error",
      });
    } finally {
      setDeleting(false);
    }
  };

  const editing = mode === "edit" || mode === "create";

  const headerAction = editing ? null : record ? (
    <Stack direction="row" spacing={1.5}>
      <Button
        color="error"
        variant="outlined"
        startIcon={<DeleteOutlineRounded />}
        onClick={() => setDeleteOpen(true)}
        sx={{ textTransform: "none" }}
      >
        Delete
      </Button>

      <Button
        variant="contained"
        startIcon={<EditRounded />}
        onClick={startEdit}
        sx={{ textTransform: "none" }}
      >
        Edit settings
      </Button>
    </Stack>
  ) : (
    <Button
      variant="contained"
      startIcon={<AddRounded />}
      onClick={startCreate}
      sx={{ textTransform: "none" }}
    >
      Add settings
    </Button>
  );

  return (
    <Box sx={{ pb: 4 }}>
      <PageHeader
        title="Company Settings"
        subtitle={
          editing
            ? mode === "create"
              ? "New settings record. Nothing is saved until you press Save."
              : "Editing the saved settings. Nothing changes until you press Save."
            : "Attendance rules, card thresholds, fines and overtime policy."
        }
        action={headerAction}
      />

      {loading ? (
        <Box py={6} display="flex" justifyContent="center">
          <CircularProgress size={30} />
        </Box>
      ) : error ? (
        <Alert
          severity="error"
          sx={{ borderRadius: 2 }}
          action={
            <Button color="inherit" size="small" onClick={loadSettings}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      ) : editing ? (
        <>
          <SettingsForm form={form} handleChange={handleChange} />

          <Divider sx={{ mb: 3 }} />

          <Stack
            direction="row"
            spacing={1.5}
            sx={{ justifyContent: "flex-end" }}
          >
            <Button
              onClick={cancelForm}
              disabled={saving}
              sx={{ textTransform: "none" }}
            >
              Cancel
            </Button>

            <Button
              variant="contained"
              onClick={handleSave}
              disabled={saving}
              sx={{ textTransform: "none" }}
            >
              {saving
                ? "Saving..."
                : mode === "create"
                  ? "Create settings"
                  : "Save changes"}
            </Button>
          </Stack>
        </>
      ) : record ? (
        <>
          {records.length > 1 && (
            <Alert
              severity="warning"
              sx={{ mb: 3, borderRadius: 2, alignItems: "center" }}
            >
              {records.length} company settings rows exist. This page shows the
              row with the lowest id, which is the one the rest of the app
              reads, so delete the extra rows to avoid settings that are saved
              but never used.
            </Alert>
          )}

          <SettingsSummary record={record} />
        </>
      ) : (
        <Card
          elevation={0}
          sx={{
            border: "1px dashed",
            borderColor: "divider",
            borderRadius: 3,
            py: 7,
            px: 3,
            textAlign: "center",
          }}
        >
          <Typography fontSize={16} fontWeight={700} color="#17365D">
            No company settings yet
          </Typography>

          <Typography
            fontSize={13.5}
            color="text.secondary"
            sx={{ mt: 1, maxWidth: 460, mx: "auto" }}
          >
            The backend has no settings record, so attendance, cards, fines and
            overtime have no configuration to read. Use Add settings above to
            create the first record.
          </Typography>
        </Card>
      )}

      <Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)}>
        <DialogTitle>Delete company settings?</DialogTitle>

        <DialogContent>
          <Typography fontSize={13} color="text.secondary">
            This removes the current company settings record. Attendance,
            cards, fines and overtime will fall back to no configuration until
            a new record is created.
          </Typography>
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setDeleteOpen(false)}>Cancel</Button>

          <Button
            color="error"
            variant="contained"
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        message={snackbar.message}
      />
    </Box>
  );
}
