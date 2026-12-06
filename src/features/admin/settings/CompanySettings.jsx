import { useCallback, useEffect, useState } from "react";
import {
  Alert,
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
  FormControlLabel,
  Grid,
  Snackbar,
  Switch,
  TextField,
  Typography,
} from "@mui/material";

import PageHeader from "../../../components/common/PageHeader";
import companySettingService, {
  fromTimeSpan,
  toTimeSpan,
} from "../../../services/companySettingService";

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

const numberField = (
  label,
  field,
  form,
  handleChange,
  { step = 1, ...rest } = {}
) => (
  <TextField
    fullWidth
    size="small"
    type="number"
    label={label}
    value={form[field]}
    onChange={(e) => handleChange(field, e.target.value)}
    inputProps={{ step, min: 0, ...rest }}
  />
);

function SectionCard({ title, subtitle, children }) {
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
        <Typography variant="h6" fontWeight={700} mb={0.5}>
          {title}
        </Typography>

        <Typography variant="body2" color="text.secondary" mb={2.5}>
          {subtitle}
        </Typography>

        <Box sx={{ pt: 1 }}>
          <Grid container spacing={2}>
            {children}
          </Grid>
        </Box>
      </CardContent>
    </Card>
  );
}

export default function CompanySettings() {
  const [settingsId, setSettingsId] = useState(null);
  const [recordCount, setRecordCount] = useState(0);
  const [form, setForm] = useState(emptySettings);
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
      const response = await companySettingService.getAll();
      const records = Array.isArray(response) ? response : [];

      // The rest of the app reads the settings row with Id = 1, so this page
      // always edits the row with the lowest id instead of whichever row the
      // list happens to return first.
      const first =
        [...records].sort(
          (left, right) =>
            Number(left.id ?? left.Id ?? 0) - Number(right.id ?? right.Id ?? 0)
        )[0] || null;

      setRecordCount(records.length);

      if (first) {
        setSettingsId(first.id ?? first.Id ?? null);
        setForm(toForm(first));
      } else {
        setSettingsId(null);
        setForm(emptySettings);
      }

      setError("");
    } catch (loadError) {
      setError(
        loadError.message || "Failed to load the company settings."
      );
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

  // Saving always updates the existing row. A new row is created only when the
  // table is empty, so the page can never leave a second row behind that the
  // rest of the app will not read.
  const handleSave = async () => {
    setSaving(true);

    try {
      if (settingsId) {
        await companySettingService.update(settingsId, toRequest(form));
      } else {
        await companySettingService.create(toRequest(form));
      }

      setSnackbar({
        open: true,
        message: "Company settings saved.",
        severity: "success",
      });

      loadSettings();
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
    setDeleting(true);

    try {
      await companySettingService.remove(settingsId);
      setDeleteOpen(false);
      setSnackbar({
        open: true,
        message: "Company settings deleted.",
        severity: "success",
      });
      loadSettings();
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

  return (
    <Box sx={{ pb: 4 }}>
      <PageHeader
        title="Company Settings"
        subtitle="Attendance rules, card thresholds, fines and overtime policy."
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
      ) : (
        <>
          {!settingsId && (
            <Alert severity="info" sx={{ mb: 3, borderRadius: 2, alignItems: "center" }}>
              No company settings record exists yet. Saving this form creates
              the first one; the app needs that row seeded in the database so a
              fresh install starts from the right values.
            </Alert>
          )}

          {recordCount > 1 && (
            <Alert
              severity="warning"
              sx={{ mb: 3, borderRadius: 2, alignItems: "center" }}
            >
              {recordCount} company settings rows exist. This page edits the row
              with the lowest id, which is the one the rest of the app reads, so
              delete the extra rows to avoid settings that are saved but never
              used.
            </Alert>
          )}

          <SectionCard
            title="Attendance"
            subtitle="Official work hours and the grace window before a late arrival becomes a blue card."
          >
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <TextField
                fullWidth
                size="small"
                type="time"
                label="Work start time"
                value={form.workStartTime}
                onChange={(e) => handleChange("workStartTime", e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <TextField
                fullWidth
                size="small"
                type="time"
                label="Work end time"
                value={form.workEndTime}
                onChange={(e) => handleChange("workEndTime", e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              {numberField(
                "Blue window (minutes)",
                "blueWindowMinutes",
                form,
                handleChange
              )}
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              {numberField(
                "Working hours per day",
                "workingHoursPerDay",
                form,
                handleChange
              )}
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              {numberField(
                "Approved leave days / month",
                "monthlyApprovedLeaveDays",
                form,
                handleChange
              )}
            </Grid>
          </SectionCard>

          <SectionCard
            title="Cards per event"
            subtitle="How many cards each attendance event issues."
          >
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              {numberField(
                "Green per early arrival",
                "greenCardsPerEarlyArrival",
                form,
                handleChange
              )}
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              {numberField(
                "Blue per late arrival",
                "blueCardsPerLateArrival",
                form,
                handleChange
              )}
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              {numberField(
                "Black per very late arrival",
                "blackCardsPerLateArrival",
                form,
                handleChange
              )}
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              {numberField(
                "Black per absence",
                "blackCardsPerAbsence",
                form,
                handleChange
              )}
            </Grid>
          </SectionCard>

          <SectionCard
            title="Rewards and fines"
            subtitle="Card counts that trigger a reward or a fine, and the amounts."
          >
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              {numberField(
                "Green cards for reward",
                "greenForReward",
                form,
                handleChange
              )}
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              {numberField(
                "Blue cards for fine",
                "blueForFine",
                form,
                handleChange
              )}
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              {numberField(
                "Black cards for fine",
                "blackForFine",
                form,
                handleChange
              )}
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              {numberField(
                "Reward amount",
                "rewardAmount",
                form,
                handleChange
              )}
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              {numberField(
                "Blue fine amount",
                "blueFineAmount",
                form,
                handleChange
              )}
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              {numberField(
                "Black fine amount",
                "blackFineAmount",
                form,
                handleChange
              )}
            </Grid>

            <Grid size={{ xs: 12 }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={form.requireFinePaymentBeforeCheckIn}
                    onChange={(e) =>
                      handleChange(
                        "requireFinePaymentBeforeCheckIn",
                        e.target.checked
                      )
                    }
                  />
                }
                label="Block check-in until unpaid fines are paid"
              />
            </Grid>
          </SectionCard>

          <SectionCard
            title="Overtime"
            subtitle="Whether overtime is enabled and how it is paid."
          >
            <Grid size={{ xs: 12 }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={form.enableOvertime}
                    onChange={(e) =>
                      handleChange("enableOvertime", e.target.checked)
                    }
                  />
                }
                label="Enable overtime"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              {numberField(
                "Overtime multiplier",
                "overtimeMultiplier",
                form,
                handleChange,
                { step: 0.1 }
              )}
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              {numberField(
                "Holiday overtime multiplier",
                "holidayOvertimeMultiplier",
                form,
                handleChange,
                { step: 0.1 }
              )}
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              {numberField(
                "Base rate per hour",
                "overtimeBaseRatePerHour",
                form,
                handleChange
              )}
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              {numberField(
                "Max overtime minutes",
                "maxOvertimeMinutes",
                form,
                handleChange
              )}
            </Grid>
          </SectionCard>

          <Divider sx={{ mb: 3 }} />

          <Box display="flex" gap={1.5} justifyContent="flex-end">
            {settingsId && (
              <Button
                color="error"
                variant="outlined"
                onClick={() => setDeleteOpen(true)}
                sx={{ textTransform: "none" }}
              >
                Delete settings
              </Button>
            )}

            <Button
              variant="contained"
              onClick={handleSave}
              disabled={saving}
              sx={{ textTransform: "none" }}
            >
              {saving
                ? "Saving..."
                : settingsId
                  ? "Save changes"
                  : "Create settings"}
            </Button>
          </Box>
        </>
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
