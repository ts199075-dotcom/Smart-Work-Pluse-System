import { useCallback, useEffect, useState } from "react";

import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  InputAdornment,
  Paper,
  Skeleton,
  Snackbar,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";

import {
  AccessTimeRounded,
  AddRounded,
  CheckRounded,
  DeleteOutlineRounded,
  EditRounded,
  EmojiEventsOutlined,
  InfoOutlined,
  MoreTimeOutlined,
  PaymentsOutlined,
  RemoveRounded,
  StyleOutlined,
  TuneRounded,
  WarningAmberRounded,
} from "@mui/icons-material";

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

// The summary and the edit form share these groups, so the page looks the same
// before and after pressing Edit.
const sections = [
  {
    key: "attendance",
    title: "Attendance",
    subtitle:
      "Official work hours and the grace window before a late arrival becomes a blue card.",
    icon: <AccessTimeRounded fontSize="small" />,
    color: "#2563EB",
    tint: "#EFF6FF",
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
    key: "cards",
    title: "Cards per event",
    subtitle: "How many cards each attendance event issues.",
    icon: <StyleOutlined fontSize="small" />,
    color: "#7C3AED",
    tint: "#F5F3FF",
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
    key: "rewards",
    title: "Rewards and fines",
    subtitle: "Card counts that trigger a reward or a fine, and the amounts.",
    icon: <EmojiEventsOutlined fontSize="small" />,
    color: "#16A34A",
    tint: "#F0FDF4",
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
      },
    ],
  },
  {
    key: "overtime",
    title: "Overtime",
    subtitle: "Whether overtime is enabled and how it is paid.",
    icon: <MoreTimeOutlined fontSize="small" />,
    color: "#B45309",
    tint: "#FFFBEB",
    fields: [
      {
        key: "enableOvertime",
        label: "Overtime",
        type: "boolean",
        onLabel: "Enabled",
        offLabel: "Disabled",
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

// ==============================
// Small display pieces
// ==============================

const isBlank = (value) =>
  value === null || value === undefined || value === "";

const numberText = (value) => Number(value).toLocaleString("en-US");

const moneyText = (value) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(
    Number(value)
  );

const dash = (
  <Typography component="span" fontSize={14} color="text.disabled">
    —
  </Typography>
);

function ValueText({ value, unit, size = 15 }) {
  return (
    <Box
      sx={{
        display: "inline-flex",
        alignItems: "baseline",
        gap: 0.5,
        fontVariantNumeric: "tabular-nums",
      }}
    >
      <Typography
        component="span"
        fontSize={size}
        fontWeight={800}
        color="#17365D"
        lineHeight={1.2}
      >
        {value}
      </Typography>

      {unit ? (
        <Typography component="span" fontSize={11.5} color="text.secondary">
          {unit}
        </Typography>
      ) : null}
    </Box>
  );
}

function MoneyText({ value, size = 15 }) {
  if (isBlank(value)) return dash;

  return (
    <Box
      sx={{
        display: "inline-flex",
        alignItems: "baseline",
        gap: 0.5,
        fontVariantNumeric: "tabular-nums",
      }}
    >
      <Typography
        component="span"
        fontSize={11}
        fontWeight={700}
        letterSpacing={0.4}
        color="text.secondary"
      >
        EGP
      </Typography>

      <Typography
        component="span"
        fontSize={size}
        fontWeight={800}
        color="#17365D"
        lineHeight={1.2}
      >
        {moneyText(value)}
      </Typography>
    </Box>
  );
}

// Yes/No as a status chip rather than a bare coloured pill.
function StatusChip({ on, onLabel = "Yes", offLabel = "No" }) {
  return (
    <Box
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 0.5,
        px: 1,
        py: 0.25,
        borderRadius: 999,
        border: "1px solid",
        bgcolor: on ? "#ECFDF5" : "#F1F5F9",
        borderColor: on ? "#BBF7D0" : "#E2E8F0",
        color: on ? "#15803D" : "#64748B",
        fontSize: 12,
        fontWeight: 700,
        lineHeight: 1.5,
        whiteSpace: "nowrap",
      }}
    >
      {on ? (
        <CheckRounded sx={{ fontSize: 14 }} />
      ) : (
        <RemoveRounded sx={{ fontSize: 14 }} />
      )}

      {on ? onLabel : offLabel}
    </Box>
  );
}

const renderFieldValue = (field, record) => {
  const raw = record[field.key];

  if (field.type === "boolean") {
    return (
      <StatusChip
        on={Boolean(raw)}
        onLabel={field.onLabel}
        offLabel={field.offLabel}
      />
    );
  }

  if (field.type === "money") return <MoneyText value={raw} />;

  if (isBlank(raw)) return dash;

  switch (field.type) {
    case "time":
      return <ValueText value={fromTimeSpan(raw)} />;

    case "minutes":
      return <ValueText value={numberText(raw)} unit="min" />;

    case "hours":
      return <ValueText value={numberText(raw)} unit="hours" />;

    case "days":
      return <ValueText value={numberText(raw)} unit="days" />;

    case "cards":
      return (
        <ValueText
          value={numberText(raw)}
          unit={Number(raw) === 1 ? "card" : "cards"}
        />
      );

    case "multiplier":
      return <ValueText value={raw} unit="×" />;

    default:
      return <ValueText value={String(raw)} />;
  }
};

// ==============================
// Card shell: tinted header with the group icon, white body
// ==============================

function SectionCard({ section, children }) {
  return (
    <Paper
      elevation={0}
      sx={{
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 3,
        overflow: "hidden",
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1.5,
          px: { xs: 2, md: 2.5 },
          py: 1.75,
          bgcolor: section.tint,
          borderBottom: "1px solid",
          borderColor: "divider",
        }}
      >
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: 2,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: "#FFFFFF",
            color: section.color,
            border: "1px solid",
            borderColor: "rgba(15, 23, 42, 0.06)",
            flexShrink: 0,
          }}
        >
          {section.icon}
        </Box>

        <Box sx={{ minWidth: 0 }}>
          <Typography
            fontSize={15}
            fontWeight={800}
            color="#17365D"
            lineHeight={1.35}
          >
            {section.title}
          </Typography>

          <Typography
            fontSize={12.5}
            color="text.secondary"
            lineHeight={1.45}
            sx={{ display: { xs: "none", sm: "block" } }}
          >
            {section.subtitle}
          </Typography>
        </Box>
      </Box>

      <Box sx={{ px: { xs: 2, md: 2.5 }, pt: 1, pb: 1.5 }}>{children}</Box>
    </Paper>
  );
}

// ==============================
// Read-only summary
// ==============================

function SpecRow({ label, last, children }) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 2,
        py: 1.25,
        minHeight: 42,
        borderBottom: last ? 0 : "1px solid",
        borderColor: "#EEF2F7",
      }}
    >
      <Typography fontSize={13} color="text.secondary" sx={{ minWidth: 0 }}>
        {label}
      </Typography>

      <Box sx={{ flexShrink: 0 }}>{children}</Box>
    </Box>
  );
}

// Two balanced columns once a group has more than three values.
const splitFields = (fields) => {
  if (fields.length <= 3) return [fields];

  const half = Math.ceil(fields.length / 2);

  return [fields.slice(0, half), fields.slice(half)];
};

function SettingsSummary({ record }) {
  return (
    <Stack spacing={2.5}>
      {sections.map((section) => {
        const values = section.fields.filter(
          (field) => field.type !== "boolean"
        );
        const flags = section.fields.filter(
          (field) => field.type === "boolean"
        );
        const columns = splitFields(values);

        return (
          <SectionCard key={section.key} section={section}>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  md: `repeat(${columns.length}, minmax(0, 1fr))`,
                },
                columnGap: { md: 5 },
              }}
            >
              {columns.map((column, columnIndex) => (
                <Box key={columnIndex}>
                  {column.map((field, index) => (
                    <SpecRow
                      key={field.key}
                      label={field.label}
                      last={
                        index === column.length - 1 &&
                        columnIndex === columns.length - 1
                      }
                    >
                      {renderFieldValue(field, record)}
                    </SpecRow>
                  ))}
                </Box>
              ))}
            </Box>

            {flags.map((field) => (
              <Box
                key={field.key}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 2,
                  py: 1.25,
                  mt: 0.5,
                  borderTop: "1px solid",
                  borderColor: "#EEF2F7",
                }}
              >
                <Typography fontSize={13} color="text.secondary">
                  {field.label}
                </Typography>

                {renderFieldValue(field, record)}
              </Box>
            ))}
          </SectionCard>
        );
      })}
    </Stack>
  );
}

// ==============================
// Edit form, card for card with the summary
// ==============================

const unitFor = (type) => {
  switch (type) {
    case "minutes":
      return "min";
    case "hours":
      return "hours";
    case "days":
      return "days";
    case "cards":
      return "cards";
    case "multiplier":
      return "×";
    default:
      return null;
  }
};

function SettingsForm({ form, handleChange }) {
  return (
    <Stack spacing={2.5}>
      {sections.map((section) => {
        const values = section.fields.filter(
          (field) => field.type !== "boolean"
        );
        const flags = section.fields.filter(
          (field) => field.type === "boolean"
        );

        return (
          <SectionCard key={section.key} section={section}>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "repeat(2, minmax(0, 1fr))",
                },
                gap: 2.5,
                pt: 2,
                pb: 1,
              }}
            >
              {values.map((field) => {
                const unit = unitFor(field.type);

                return (
                  <TextField
                    key={field.key}
                    fullWidth
                    size="small"
                    label={field.label}
                    type={field.type === "time" ? "time" : "number"}
                    value={form[field.key]}
                    onChange={(event) =>
                      handleChange(field.key, event.target.value)
                    }
                    slotProps={{
                      htmlInput:
                        field.type === "time"
                          ? undefined
                          : {
                              step: field.type === "multiplier" ? 0.1 : 1,
                              min: 0,
                            },
                      inputLabel:
                        field.type === "time" ? { shrink: true } : undefined,
                      input: {
                        startAdornment:
                          field.type === "money" ? (
                            <InputAdornment position="start">
                              <Typography
                                fontSize={11.5}
                                fontWeight={700}
                                color="text.secondary"
                              >
                                EGP
                              </Typography>
                            </InputAdornment>
                          ) : undefined,
                        endAdornment: unit ? (
                          <InputAdornment position="end">
                            <Typography fontSize={11.5} color="text.secondary">
                              {unit}
                            </Typography>
                          </InputAdornment>
                        ) : undefined,
                      },
                    }}
                  />
                );
              })}
            </Box>

            {flags.map((field) => (
              <Box
                key={field.key}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 2,
                  py: 1.25,
                  mb: 1,
                  borderTop: "1px solid",
                  borderColor: "#EEF2F7",
                }}
              >
                <Typography fontSize={13} color="text.secondary">
                  {field.label}
                </Typography>

                <Switch
                  size="small"
                  checked={Boolean(form[field.key])}
                  onChange={(event) =>
                    handleChange(field.key, event.target.checked)
                  }
                  inputProps={{ "aria-label": field.label }}
                />
              </Box>
            ))}
          </SectionCard>
        );
      })}
    </Stack>
  );
}

// ==============================
// At-a-glance strip under the page title
// ==============================

function GlanceStrip({ record }) {
  const start = fromTimeSpan(record.workStartTime) || "—";
  const end = fromTimeSpan(record.workEndTime) || "—";

  const items = [
    {
      label: "Working hours",
      icon: <AccessTimeRounded />,
      color: "#2563EB",
      tint: "#EFF6FF",
      value: (
        <ValueText value={`${start} – ${end}`} size={19} />
      ),
      caption: `${numberText(record.workingHoursPerDay ?? 0)} hours per day`,
    },
    {
      label: "Overtime",
      icon: <MoreTimeOutlined />,
      color: "#B45309",
      tint: "#FFFBEB",
      value: (
        <StatusChip
          on={Boolean(record.enableOvertime)}
          onLabel="Enabled"
          offLabel="Disabled"
        />
      ),
      caption: record.enableOvertime
        ? `${record.overtimeMultiplier ?? "—"}× normal, ${record.holidayOvertimeMultiplier ?? "—"}× holiday`
        : "No overtime is recorded or paid",
    },
    {
      label: "Blue card fine",
      icon: <PaymentsOutlined />,
      color: "#2563EB",
      tint: "#EFF6FF",
      value: <MoneyText value={record.blueFineAmount} size={19} />,
      caption: `After ${numberText(record.blueForFine ?? 0)} blue cards`,
    },
    {
      label: "Black card fine",
      icon: <PaymentsOutlined />,
      color: "#111827",
      tint: "#F1F5F9",
      value: <MoneyText value={record.blackFineAmount} size={19} />,
      caption: `After ${numberText(record.blackForFine ?? 0)} black cards`,
    },
  ];

  return (
    <Paper
      elevation={0}
      sx={{
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 3,
        overflow: "hidden",
      }}
    >
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, minmax(0, 1fr))",
            lg: "repeat(4, minmax(0, 1fr))",
          },
        }}
      >
        {items.map((item, index) => (
          <Box
            key={item.label}
            sx={{
              px: { xs: 2, md: 2.5 },
              py: { xs: 1.75, md: 2 },
              borderColor: "divider",
              borderTop: {
                xs: index === 0 ? 0 : "1px solid",
                sm: index < 2 ? 0 : "1px solid",
                lg: 0,
              },
              borderLeft: {
                xs: 0,
                sm: index % 2 === 1 ? "1px solid" : 0,
                lg: index === 0 ? 0 : "1px solid",
              },
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                mb: 1,
              }}
            >
              <Box
                sx={{
                  width: 26,
                  height: 26,
                  borderRadius: 1.5,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  bgcolor: item.tint,
                  color: item.color,
                  "& svg": { fontSize: 16 },
                }}
              >
                {item.icon}
              </Box>

              <Typography
                fontSize={11}
                fontWeight={700}
                letterSpacing={0.6}
                textTransform="uppercase"
                color="text.secondary"
              >
                {item.label}
              </Typography>
            </Box>

            <Box sx={{ mb: 0.75 }}>{item.value}</Box>

            <Typography fontSize={11.5} color="text.secondary" lineHeight={1.45}>
              {item.caption}
            </Typography>
          </Box>
        ))}
      </Box>
    </Paper>
  );
}

// ==============================
// Page
// ==============================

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

  const saveLabel = saving
    ? "Saving..."
    : mode === "create"
      ? "Create settings"
      : "Save changes";

  const headerAction = editing ? (
    <Stack direction="row" spacing={1.5}>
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
        startIcon={<CheckRounded />}
        sx={{ textTransform: "none" }}
      >
        {saveLabel}
      </Button>
    </Stack>
  ) : record ? (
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
  ) : null;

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
        <Stack spacing={2.5}>
          <Skeleton variant="rounded" height={116} sx={{ borderRadius: 3 }} />

          {[0, 1, 2, 3].map((row) => (
            <Skeleton
              key={row}
              variant="rounded"
              height={row === 0 ? 190 : 168}
              sx={{ borderRadius: 3 }}
            />
          ))}
        </Stack>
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

          <Paper
            elevation={0}
            sx={{
              mt: 3,
              px: { xs: 2, md: 2.5 },
              py: 1.5,
              borderRadius: 3,
              border: "1px solid",
              borderColor: "divider",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 2,
              flexWrap: "wrap",
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                color: "text.secondary",
                minWidth: 0,
              }}
            >
              <InfoOutlined sx={{ fontSize: 17 }} />

              <Typography fontSize={12.5}>
                {mode === "create"
                  ? "Creating a new settings record."
                  : "Editing the saved settings."}
              </Typography>
            </Box>

            <Stack direction="row" spacing={1.5}>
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
                startIcon={<CheckRounded />}
                sx={{ textTransform: "none" }}
              >
                {saveLabel}
              </Button>
            </Stack>
          </Paper>
        </>
      ) : record ? (
        <Stack spacing={2.5}>
          <GlanceStrip record={record} />

          {records.length > 1 && (
            <Alert
              severity="warning"
              icon={<WarningAmberRounded fontSize="inherit" />}
              sx={{ borderRadius: 2, alignItems: "center" }}
            >
              {records.length} company settings rows exist. This page shows the
              row with the lowest id, which is the one the rest of the app
              reads, so delete the extra rows to avoid settings that are saved
              but never used.
            </Alert>
          )}

          <SettingsSummary record={record} />
        </Stack>
      ) : (
        <Paper
          elevation={0}
          sx={{
            border: "1px dashed",
            borderColor: "#CBD5E1",
            borderRadius: 3,
            bgcolor: "#FFFFFF",
            py: { xs: 5, md: 7 },
            px: 3,
            textAlign: "center",
          }}
        >
          <Box
            sx={{
              width: 60,
              height: 60,
              borderRadius: 3,
              mx: "auto",
              mb: 2,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              bgcolor: "#EFF6FF",
              color: "#2563EB",
            }}
          >
            <TuneRounded sx={{ fontSize: 28 }} />
          </Box>

          <Typography fontSize={17} fontWeight={800} color="#17365D">
            No company settings yet
          </Typography>

          <Typography
            fontSize={13.5}
            color="text.secondary"
            sx={{ mt: 1, maxWidth: 470, mx: "auto", lineHeight: 1.7 }}
          >
            The backend has no settings record, so attendance, cards, fines and
            overtime have no configuration to read.
          </Typography>

          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            sx={{ flexWrap: "wrap", justifyContent: "center", mt: 2.5 }}
          >
            {sections.map((section) => (
              <Box
                key={section.key}
                sx={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 0.75,
                  px: 1.25,
                  py: 0.5,
                  borderRadius: 999,
                  border: "1px solid",
                  borderColor: "#E2E8F0",
                  bgcolor: "#F8FAFC",
                  fontSize: 12,
                  fontWeight: 600,
                  color: "text.secondary",
                  "& svg": { fontSize: 15, color: section.color },
                }}
              >
                {section.icon}
                {section.title}
              </Box>
            ))}
          </Stack>

          <Button
            variant="contained"
            startIcon={<AddRounded />}
            onClick={startCreate}
            sx={{ mt: 3, textTransform: "none" }}
          >
            Add settings
          </Button>
        </Paper>
      )}

      <Dialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
            <Box
              sx={{
                width: 34,
                height: 34,
                borderRadius: 2,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                bgcolor: "#FEF2F2",
                color: "#DC2626",
                flexShrink: 0,
              }}
            >
              <DeleteOutlineRounded sx={{ fontSize: 19 }} />
            </Box>

            <Typography fontSize={17} fontWeight={800} color="#17365D">
              Delete company settings?
            </Typography>
          </Box>
        </DialogTitle>

        <DialogContent>
          <Typography fontSize={13} color="text.secondary">
            This removes the current company settings record. Attendance,
            cards, fines and overtime will fall back to no configuration until
            a new record is created.
          </Typography>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            onClick={() => setDeleteOpen(false)}
            sx={{ textTransform: "none" }}
          >
            Cancel
          </Button>

          <Button
            color="error"
            variant="contained"
            onClick={handleDelete}
            disabled={deleting}
            sx={{ textTransform: "none" }}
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
