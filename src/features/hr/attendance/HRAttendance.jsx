import AdminAttendance from "../../admin/attendance/AdminAttendance";
import hrService from "../../../services/hrService";

export default function HRAttendance() {
  return (
    <AdminAttendance
      title="Attendance"
      subtitle="Review employee attendance records and statuses."
      notice="HR can record their own check-in and check-out and can view every employee record, but cannot delete records."
      fetchRecords={hrService.getAttendanceRecords}
      fetchRecordById={hrService.getAttendanceRecordById}
      allowDelete={false}
    />
  );
}
