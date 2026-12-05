# HR API Readiness

Inventory only — no invented contracts. Reflects what is actually wired on the
`hr_pages_API` branch, checked against the backend controllers.

## Existing frontend API layer

| Service | Endpoint | Status |
|---|---|---|
| `authService.loginUser` | `POST /api/UserAuth/login` | Integrated |
| `authService.registerUser` | `POST /api/UserAuth/register` | Integrated (Admin/HR) |
| `profileService.getMyProfile` | `GET /api/Profile/ShowProfile` | Integrated (Member) |
| `profileService.updateMyProfile` | `PUT /api/Profile/UpdateProfile` | Integrated |
| `profileService.updateMyPassword` | `PUT /api/Profile/UpdatePassword` | Integrated |
| `apiRequest` | Bearer token + JSON/FormData | Shared client |

Proxy: Vite `/api` → `https://localhost:7295`

Auth roles from JWT claim map: Admin→admin, Manager→team-leader, HR→hr, Employee→member.

## HR pages — wired to the backend

| Page | Endpoint | Notes |
|---|---|---|
| Attendance | `GET /api/HR/ShowAllAttendanceRecords` | Read only. Shared Admin attendance page with `allowDelete=false`. |
| Cards | `GET /api/HR/ShowAllCards`, `PUT /api/Card/cancel/{id}` | Shared Admin disciplinary page with fines hidden; cancel is allowed for HR. |
| Notifications | `/api/HR/GetAllNotification`, `/api/HR/GetNotificationById/{id}` | Shared notifications page (hr role maps to `/HR`). |
| Dashboard | Attendance + cards + unread notifications | Live counts from `hrService`; the rest is labeled. |
| Employees → Add Employee | `POST /api/UserAuth/register` | Navigates to `/register`, which HR is allowed to use. |

## HR pages — no backend behind them (labeled "Preview only" in the UI)

| Page | What is missing |
|---|---|
| Employees | HR cannot list, edit or delete employees. `ShowAllMembers` is Admin only. The page shows an honest empty state plus the real Add Employee action. |
| Overtime | No list endpoint. Approve/reject exist (`/api/OvertimeSession/...`) but need request ids, which nothing returns to HR. Actions disabled. |
| Payroll | No payroll endpoints at all. Pay actions disabled. |
| Leaves | No leave endpoints at all. Approve/reject disabled. |
| Fines & Rewards | `ShowAllFines` is Finance/Admin only; no rewards endpoint. The HR nav item now opens Cards. |
| Reports | No report aggregates. All figures are samples; the CSV export is labeled SAMPLE DATA. |

## Integration checklist (when contracts exist)

1. Add domain services under `src/services/` (e.g. `employeeService.js`) using `apiRequest` only.
2. Remove the "Preview only" alerts and re-enable the disabled actions once the matching endpoints exist.
3. Wire loading / error / empty states on each HR page (already in place on the shared pages).
4. Reuse `AuthContext` token via `apiRequest` — do not duplicate auth headers.
5. Do not change request/response shapes without backend evidence.
