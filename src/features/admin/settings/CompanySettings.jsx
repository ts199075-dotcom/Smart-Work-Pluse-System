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
// before and after pressing Edit. Values flagged heroOnly are the headline
// facts in the summary strip, so the summary cards leave them out instead of
// repeating them.
const sections = [
  {
    key: "attendance",
    title: "Attendance",
    subtitle: "Official work hours and the grace window before a late arrival.",
    icon: <AccessTimeRounded />,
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
    icon: <StyleOutlined />,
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
    subtitle: "Card counts that trigger each reward or fine.",
    icon: <EmojiEventsOutlined />,
    fields: [
      { key: "greenForReward", label: "Green cards for reward", type: "cards" },
      { key: "blueForFine", label: "Blue cards for fine", type: "cards" },
      { key: "blackForFine", label: "Black cards for fine", type: "cards" },
      { key: "rewardAmount", label: "Reward amount", type: "money", heroOnly: true },
      {
        key: "blueFineAmount",
        label: "Blue fine amount",
        type: "money",
        heroOnly: true,
      },
      {
        key: "blackFineAmount",
        label: "Black fine amount",
        type: "money",
        heroOnly: true,
      },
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
    subtitle: "How extra hours are paid.",
    icon: <MoreTimeOutlined />,
    fields: [
      {
        key: "enableOvertime",
        label: "Overtime",
        type: "boolean",
        heroOnly: true,
        onLabel: "On",
        offLabel: "Off",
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
// Values
// ==============================

const isBlank = (value) =>
  value === null || value === undefined || value === "";

const numberText = (value) => Number(value).toLocaleString("en-US");

const moneyText = (value) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(
    Number(value)
  );

const dash = (
  <Typography component="span" fontSize={13} color="text.disabled">
    —
  </Typography>
);

function ValueText({ value, unit, size = 13.5, color = "#17365D" }) {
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
        fontWeight={800}
        color={color}
        lineHeight={1.2}
        sx={{ fontSize: size }}
      >
        {value}
      </Typography>

      {unit ? (
        <Typography component="span" fontSize={11} color="text.secondary">
          {unit}
        </Typography>
      ) : null}
    </Box>
  );
}

function MoneyText({
  value,
  size = 13.5,
  unitSize = 11,
  color = "#17365D",
  unitColor,
}) {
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
        fontWeight={700}
        letterSpacing={0.4}
        color={unitColor || "text.secondary"}
        sx={{ fontSize: unitSize }}
      >
        EGP
      </Typography>

      <Typography
        component="span"
        fontWeight={800}
        color={color}
        lineHeight={1.2}
        sx={{ fontSize: size }}
      >
        {moneyText(value)}
      </Typography>
    </Box>
  );
}

// Yes/No and On/Off as a status chip. Colour carries the meaning: green when
// something is on or allowed, neutral when it is off.
function StatusChip({ on, onLabel = "Yes", offLabel = "No", dark = false }) {
  const palette = dark
    ? {
        bgcolor: on ? "rgba(22, 163, 74, 0.18)" : "rgba(148, 163, 184, 0.18)",
        borderColor: on ? "rgba(134, 239, 172, 0.35)" : "rgba(203, 213, 225, 0.3)",
        color: on ? "#86EFAC" : "#CBD5E1",
      }
    : {
        bgcolor: on ? "#ECFDF5" : "#F1F5F9",
        borderColor: on ? "#BBF7D0" : "#E2E8F0",
        color: on ? "#15803D" : "#64748B",
      };

  return (
    <Box
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 0.5,
        px: dark ? 1.1 : 0.9,
        py: dark ? 0.3 : 0.15,
        borderRadius: 999,
        border: "1px solid",
        fontSize: dark ? 12.5 : 11.5,
        fontWeight: 700,
        lineHeight: 1.6,
        whiteSpace: "nowrap",
        ...palette,
      }}
    >
      {on ? (
        <CheckRounded sx={{ fontSize: dark ? 15 : 13 }} />
      ) : (
        <RemoveRounded sx={{ fontSize: dark ? 15 : 13 }} />
      )}

      {on ? onLabel : offLabel}
    </Box>
  );
}

const renderFieldValue = (field, record, options = {}) => {
  const raw = record[field.key];

  if (field.type === "boolean") {
    return (
      <StatusChip
        on={Boolean(raw)}
        onLabel={field.onLabel}
        offLabel={field.offLabel}
        dark={options.dark}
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
      return <ValueText value={numberText(raw)} unit="h" />;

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
// Hero: the headline facts, and the only place they appear
// ==============================

function HeroStrip({ record }) {
  const start = fromTimeSpan(record.workStartTime) || "—";
  const end = fromTimeSpan(record.workEndTime) || "—";
  const overtimeOn = Boolean(record.enableOvertime);

  const items = [
    {
      label: "Working hours",
      value: (
        <ValueText
          value={`${start} – ${end}`}
          size={{ xs: 20, sm: 22, lg: 24 }}
          color="#FFFFFF"
        />
      ),
    },
    {
      label: "Overtime",
      value: (
        <StatusChip on={overtimeOn} onLabel="On" offLabel="Off" dark />
      ),
    },
    {
      label: "Reward",
      value: (
        <MoneyText
          value={record.rewardAmount}
          size={{ xs: 20, sm: 22, lg: 24 }}
          unitSize={{ xs: 9.5, sm: 10, lg: 11 }}
          color="#FFFFFF"
          unitColor="rgba(255,255,255,0.6)"
        />
      ),
    },
    {
      label: "Blue card fine",
      value: (
        <MoneyText
          value={record.blueFineAmount}
          size={{ xs: 20, sm: 22, lg: 24 }}
          unitSize={{ xs: 9.5, sm: 10, lg: 11 }}
          color="#FFFFFF"
          unitColor="rgba(255,255,255,0.6)"
        />
      ),
    },
    {
      label: "Black card fine",
      value: (
        <MoneyText
          value={record.blackFineAmount}
          size={{ xs: 20, sm: 22, lg: 24 }}
          unitSize={{ xs: 9.5, sm: 10, lg: 11 }}
          color="#FFFFFF"
          unitColor="rgba(255,255,255,0.6)"
        />
      ),
    },
  ];

  return (
    <Paper
      elevation={0}
      sx={{
        borderRadius: 3,
        px: { xs: 2.5, md: 3 },
        py: { xs: 2.5, md: 3.25 },
        color: "#FFFFFF",
        background: "linear-gradient(135deg, #17365D 0%, #1B3F6B 62%, #23507F 100%)",
        boxShadow: "0 12px 30px rgba(23, 54, 93, 0.16)",
      }}
    >
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "repeat(2, minmax(0, 1fr))",
            sm: "repeat(2, minmax(0, 1fr))",
            md: "repeat(6, minmax(0, 1fr))",
            lg: "repeat(5, minmax(0, 1fr))",
          },
          columnGap: { xs: 2, md: 3 },
          rowGap: { xs: 2.25, md: 2.5 },
        }}
      >
        {items.map((item, index) => (
          <Box
            key={item.label}
            sx={{
              minWidth: 0,
              gridColumn: {
                md: index < 3 ? "span 2" : "span 3",
                lg: "auto",
              },
            }}
          >
            <Typography
              fontSize={10.5}
              fontWeight={700}
              letterSpacing={0.9}
              textTransform="uppercase"
              color="rgba(255, 255, 255, 0.62)"
              sx={{ mb: 0.75 }}
            >
              {item.label}
            </Typography>

            <Box>{item.value}</Box>
          </Box>
        ))}
      </Box>
    </Paper>
  );
}

// ==============================
// Cards
// ==============================

function SectionCard({ section, subtitle, children }) {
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
          gap: 1.25,
          px: 2.25,
          py: 1.5,
          borderBottom: "1px solid",
          borderColor: "#EEF2F7",
        }}
      >
        <Box
          sx={{
            width: 28,
            height: 28,
            borderRadius: 1.5,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: "#F1F5F9",
            color: "#17365D",
            flexShrink: 0,
            "& svg": { fontSize: 17 },
          }}
        >
          {section.icon}
        </Box>

        <Box sx={{ minWidth: 0 }}>
          <Typography
            fontSize={14}
            fontWeight={800}
            color="#17365D"
            lineHeight={1.4}
          >
            {section.title}
          </Typography>

          {subtitle ? (
            <Typography
              fontSize={11.5}
              color="text.secondary"
              lineHeight={1.4}
              sx={{ display: { xs: "none", sm: "block" } }}
            >
              {subtitle}
            </Typography>
          ) : null}
        </Box>
      </Box>

      <Box sx={{ px: 2.25, pb: 1 }}>{children}</Box>
    </Paper>
  );
}

function PairCell({ label, children }) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "baseline",
        justifyContent: "space-between",
        gap: 1.5,
        py: 0.85,
        minWidth: 0,
      }}
    >
      <Typography
        fontSize={12.5}
        color="text.secondary"
        lineHeight={1.5}
        sx={{ minWidth: 0 }}
      >
        {label}
      </Typography>

      <Box sx={{ flexShrink: 0 }}>{children}</Box>
    </Box>
  );
}

const pairRows = (fields) => {
  const rows = [];

  for (let index = 0; index < fields.length; index += 2) {
    rows.push(fields.slice(index, index + 2));
  }

  return rows;
};

function PairGrid({ fields, record }) {
  const rows = pairRows(fields);

  return (
    <Box>
      {rows.map((row, rowIndex) => (
        <Box
          key={rowIndex}
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" },
            columnGap: 3,
            borderBottom:
              rowIndex === rows.length - 1 ? 0 : "1px solid #F1F5F9",
          }}
        >
          {row.map((field) => (
            <PairCell key={field.key} label={field.label}>
              {renderFieldValue(field, record)}
            </PairCell>
          ))}
        </Box>
      ))}
    </Box>
  );
}

function FlagRow({ label, children }) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 2,
        py: 0.85,
        borderTop: "1px solid #F1F5F9",
      }}
    >
      <Typography fontSize={12.5} color="text.secondary">
        {label}
      </Typography>

      {children}
    </Box>
  );
}

function SettingsSummary({ record }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", lg: "repeat(2, minmax(0, 1fr))" },
        gap: 2.5,
        alignItems: "start",
      }}
    >
      {sections.map((section) => {
        const values = section.fields.filter(
          (field) => field.type !== "boolean" && !field.heroOnly
        );
        const flags = section.fields.filter(
          (field) => field.type === "boolean" && !field.heroOnly
        );

        const subtitle =
          section.key === "overtime" && !record.enableOvertime
            ? "Overtime is off, so these rates are not applied."
            : section.subtitle;

        return (
          <SectionCard key={section.key} section={section} subtitle={subtitle}>
            <PairGrid fields={values} record={record} />

            {flags.map((field) => (
              <FlagRow key={field.key} label={field.label}>
                {renderFieldValue(field, record)}
              </FlagRow>
            ))}
          </SectionCard>
        );
      })}
    </Box>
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
      return "h";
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
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", lg: "repeat(2, minmax(0, 1fr))" },
        gap: 2.5,
        alignItems: "start",
      }}
    >
      {sections.map((section) => {
        const values = section.fields.filter(
          (field) => field.type !== "boolean"
        );
        const flags = section.fields.filter(
          (field) => field.type === "boolean"
        );
        const rows = pairRows(values);

        return (
          <SectionCard key={section.key} section={section} subtitle={section.subtitle}>
            <Box sx={{ pt: 1.75 }}>
              {rows.map((row, rowIndex) => (
                <Box
                  key={rowIndex}
                  sx={{
                    display: "grid",
                    gridTemplateColumns: {
                      xs: "1fr",
                      sm: "repeat(2, minmax(0, 1fr))",
                    },
                    columnGap: 2,
                    rowGap: 2,
                    mb: rowIndex === rows.length - 1 ? 0 : 2,
                  }}
                >
                  {row.map((field) => {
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
                                <Typography
                                  fontSize={11.5}
                                  color="text.secondary"
                                >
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
                  py: 1,
                  mt: 2,
                  borderTop: "1px solid #F1F5F9",
                }}
              >
                <Typography fontSize={12.5} color="text.secondary">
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
    </Box>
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
          <Skeleton variant="rounded" height={132} sx={{ borderRadius: 3 }} />

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                lg: "repeat(2, minmax(0, 1fr))",
              },
              gap: 2.5,
            }}
          >
            {[0, 1, 2, 3].map((card) => (
              <Skeleton
                key={card}
                variant="rounded"
                height={150}
                sx={{ borderRadius: 3 }}
              />
            ))}
          </Box>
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
              mt: 2.5,
              px: 2.25,
              py: 1.25,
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
              <InfoOutlined sx={{ fontSize: 16 }} />

              <Typography fontSize={12}>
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
          <HeroStrip record={record} />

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
              width: 56,
              height: 56,
              borderRadius: 3,
              mx: "auto",
              mb: 2,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              bgcolor: "#F1F5F9",
              color: "#17365D",
            }}
          >
            <TuneRounded sx={{ fontSize: 26 }} />
          </Box>

          <Typography fontSize={16} fontWeight={800} color="#17365D">
            No company settings yet
          </Typography>

          <Typography
            fontSize={13}
            color="text.secondary"
            sx={{ mt: 1, maxWidth: 460, mx: "auto", lineHeight: 1.7 }}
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
                  py: 0.4,
                  borderRadius: 999,
                  border: "1px solid",
                  borderColor: "#E2E8F0",
                  bgcolor: "#F8FAFC",
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: "text.secondary",
                  "& svg": { fontSize: 14, color: "#17365D" },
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
                width: 32,
                height: 32,
                borderRadius: 2,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                bgcolor: "#FEF2F2",
                color: "#DC2626",
                flexShrink: 0,
              }}
            >
              <DeleteOutlineRounded sx={{ fontSize: 18 }} />
            </Box>

            <Typography fontSize={16} fontWeight={800} color="#17365D">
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
