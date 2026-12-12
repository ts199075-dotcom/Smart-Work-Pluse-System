import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from "@mui/material";

// Read-only "record details" dialog fed by a by-id endpoint. `fields` is a
// list of { label, value } rows; empty values render as a dash.
export default function DetailsDialog({
  open,
  onClose,
  title,
  loading = false,
  error = "",
  fields = [],
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      slotProps={{ paper: { sx: { borderRadius: "14px" } } }}
    >
      <DialogTitle sx={{ color: "#17365D", fontWeight: 700 }}>
        {title}
      </DialogTitle>

      <DialogContent dividers>
        {loading ? (
          <Box sx={{ py: 4, display: "flex", justifyContent: "center" }}>
            <CircularProgress size={26} />
          </Box>
        ) : error ? (
          <Typography sx={{ fontSize: 13 }} color="error.main">
            {error}
          </Typography>
        ) : (
          <Box sx={{ display: "grid", rowGap: 1.2, gridTemplateColumns: "1fr 1.4fr" }}>
            {fields.map((field) => (
              <Box key={field.label} sx={{ display: "contents" }}>
                <Typography sx={{ fontSize: 13 }} color="text.secondary">
                  {field.label}
                </Typography>

                <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                  {field.value === null ||
                  field.value === undefined ||
                  field.value === ""
                    ? "—"
                    : String(field.value)}
                </Typography>
              </Box>
            ))}
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose} sx={{ textTransform: "none" }}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}
