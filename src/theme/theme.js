import { createTheme } from "@mui/material/styles";
import colors from "./colors";
import typography from "./typography";
import { brand, surface, text, tone } from "./tokens";

const theme = createTheme({
  palette: {
    mode: "light",

    primary: {
      main: colors.secondary.main,
      light: colors.secondary.light,
      dark: colors.secondary.dark,
      contrastText: "#FFFFFF",
    },

    secondary: {
      main: colors.primary.main,
      light: colors.primary.light,
      dark: colors.primary.dark,
      contrastText: "#FFFFFF",
    },

    background: {
      default: colors.background.default,
      paper: colors.background.paper,
    },

    text: {
      primary: colors.text.primary,
      secondary: colors.text.secondary,
      disabled: colors.text.disabled,
    },

    success: {
      main: colors.status.success,
    },

    warning: {
      main: colors.status.warning,
    },

    error: {
      main: colors.status.error,
    },

    info: {
      main: colors.status.info,
    },

    divider: colors.border,

    brand: {
      navy: colors.primary.main,
      accent: colors.secondary.main,
    },

    attendance: {
      green: colors.attendance.green,
      blue: colors.attendance.blue,
      black: colors.attendance.black,
    },
  },

  typography,

  shape: {
    borderRadius: 14,
  },

  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: surface.canvas,
          color: text.primary,
        },
      },
    },

    // Cards sit on the canvas as white surfaces with a hairline border and no
    // drop shadow.
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          backgroundImage: "none",
          borderRadius: "14px",
        },
      },
    },

    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          borderRadius: "14px",
          border: `1px solid ${surface.border}`,
          boxShadow: "none",
        },
      },
    },

    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: "10px",
          textTransform: "none",
          fontWeight: 600,
          fontSize: 14,
          letterSpacing: 0,
          minWidth: 0,
          paddingInline: 18,
          height: 40,
          boxShadow: "none",
          "&:hover": { boxShadow: "none" },
        },
        sizeSmall: {
          height: 32,
          paddingInline: 14,
          fontSize: 13,
        },
        sizeLarge: {
          height: 44,
          paddingInline: 22,
          fontSize: 14,
        },
        containedPrimary: {
          backgroundColor: brand.blue,
          "&:hover": { backgroundColor: brand.blueDark },
          "&.Mui-disabled": {
            backgroundColor: surface.muted,
            color: text.muted,
          },
        },
        containedSecondary: {
          backgroundColor: brand.navy,
          "&:hover": { backgroundColor: brand.navyDark },
        },
        outlined: {
          borderColor: surface.borderControl,
          color: brand.navy,
          backgroundColor: surface.card,
          "&:hover": {
            borderColor: brand.blue,
            backgroundColor: surface.card,
          },
        },
        outlinedError: {
          borderColor: "#F3C6C6",
          color: tone.error.fg,
          "&:hover": { borderColor: tone.error.solid, backgroundColor: "#FEF7F7" },
        },
        text: {
          color: brand.blue,
          "&:hover": { backgroundColor: brand.blueTint },
        },
      },
    },

    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: "10px",
          color: text.secondary,
        },
      },
    },

    MuiInputBase: {
      styleOverrides: {
        root: { fontSize: 14 },
      },
    },

    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: "10px",
          backgroundColor: surface.card,
          fontSize: 14,
          "& .MuiOutlinedInput-notchedOutline": {
            borderColor: surface.borderControl,
          },
          "&:hover .MuiOutlinedInput-notchedOutline": {
            borderColor: "#C3CFDF",
          },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
            borderColor: brand.blue,
            borderWidth: "1px",
          },
          "&.Mui-disabled": { backgroundColor: surface.sunken },
        },
        inputSizeSmall: { paddingTop: 9, paddingBottom: 9 },
      },
    },

    MuiInputLabel: {
      styleOverrides: {
        root: {
          fontSize: 13,
          fontWeight: 600,
          color: "#334155",
        },
      },
    },

    MuiFormHelperText: {
      styleOverrides: {
        root: { fontSize: 12, marginLeft: 0 },
      },
    },

    MuiFormControlLabel: {
      styleOverrides: {
        label: { fontSize: 14 },
      },
    },

    MuiTableContainer: {
      styleOverrides: {
        root: { borderRadius: "14px" },
      },
    },

    MuiTable: {
      styleOverrides: {
        root: { borderCollapse: "separate", borderSpacing: 0 },
      },
    },

    MuiTableHead: {
      styleOverrides: {
        root: {
          "& .MuiTableCell-root": {
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            color: text.secondary,
            backgroundColor: surface.card,
            borderBottom: `1px solid ${surface.border}`,
            paddingTop: 14,
            paddingBottom: 14,
            whiteSpace: "nowrap",
          },
        },
      },
    },

    MuiTableCell: {
      styleOverrides: {
        root: {
          fontSize: 14,
          color: text.primary,
          borderBottom: `1px solid ${surface.borderSoft}`,
          paddingTop: 15,
          paddingBottom: 15,
          paddingLeft: 16,
          paddingRight: 16,
        },
        sizeSmall: {
          paddingTop: 10,
          paddingBottom: 10,
        },
      },
    },

    MuiTableRow: {
      styleOverrides: {
        root: {
          "&:last-of-type .MuiTableCell-root": { borderBottom: "none" },
          "&.MuiTableRow-hover:hover": { backgroundColor: surface.sunken },
        },
      },
    },

    // Status badges are tinted, not solid: the words carry the meaning and
    // the tint only supports it.
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          height: 24,
          fontSize: 12,
          fontWeight: 600,
        },
        label: { paddingLeft: 10, paddingRight: 10 },
        sizeSmall: { height: 22, fontSize: 11 },
        filledPrimary: { backgroundColor: tone.info.bg, color: tone.info.fg },
        filledSuccess: { backgroundColor: tone.success.bg, color: tone.success.fg },
        filledWarning: { backgroundColor: tone.warning.bg, color: tone.warning.fg },
        filledError: { backgroundColor: tone.error.bg, color: tone.error.fg },
        filledInfo: { backgroundColor: tone.info.bg, color: tone.info.fg },
        outlinedPrimary: { borderColor: tone.info.bg, color: tone.info.fg },
        outlinedSuccess: { borderColor: tone.success.bg, color: tone.success.fg },
        outlinedWarning: { borderColor: tone.warning.bg, color: tone.warning.fg },
        outlinedError: { borderColor: tone.error.bg, color: tone.error.fg },
      },
    },

    MuiLinearProgress: {
      styleOverrides: {
        root: {
          height: 6,
          borderRadius: 999,
          backgroundColor: "#E8EDF5",
        },
        bar: { borderRadius: 999 },
      },
    },

    MuiDivider: {
      styleOverrides: {
        root: { borderColor: surface.borderSoft },
      },
    },

    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: "16px",
          padding: "8px",
          border: `1px solid ${surface.border}`,
        },
      },
    },

    MuiDialogTitle: {
      styleOverrides: {
        root: { fontSize: 20, fontWeight: 600, color: brand.navy, padding: "16px 20px 8px" },
      },
    },

    MuiDialogContent: {
      styleOverrides: {
        root: { padding: "4px 20px 8px" },
      },
    },

    MuiDialogActions: {
      styleOverrides: {
        root: { padding: "16px 20px 12px", gap: 8 },
      },
    },

    MuiMenu: {
      styleOverrides: {
        paper: {
          borderRadius: "12px",
          border: `1px solid ${surface.border}`,
          marginTop: 4,
        },
      },
    },

    MuiMenuItem: {
      styleOverrides: {
        root: { fontSize: 14, borderRadius: "8px", marginInline: 6 },
      },
    },

    MuiTabs: {
      styleOverrides: {
        root: { minHeight: 40 },
        indicator: { height: 3, borderRadius: 3 },
      },
    },

    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: "none",
          fontSize: 14,
          fontWeight: 600,
          minHeight: 40,
          paddingInline: 14,
          color: text.secondary,
          "&.Mui-selected": { color: brand.navy },
        },
      },
    },

    MuiAlert: {
      styleOverrides: {
        root: { borderRadius: "10px", fontSize: 13, alignItems: "center" },
        message: { fontSize: 13, padding: "2px 0" },
      },
    },

    MuiTooltip: {
      styleOverrides: {
        tooltip: { borderRadius: "8px", fontSize: 12, padding: "6px 10px" },
      },
    },

    MuiAvatar: {
      styleOverrides: {
        rounded: { borderRadius: "10px" },
      },
    },

    MuiBadge: {
      styleOverrides: {
        badge: { fontSize: 10, fontWeight: 700, height: 16, minWidth: 16 },
      },
    },

    MuiCheckbox: {
      styleOverrides: {
        root: { borderRadius: "6px" },
      },
    },

    MuiSwitch: {
      styleOverrides: {
        root: { padding: 8 },
      },
    },

    MuiSelect: {
      styleOverrides: {
        root: { fontSize: 14 },
      },
    },

    MuiListItemButton: {
      styleOverrides: {
        root: { borderRadius: "10px" },
      },
    },
  },
});

export default theme;
