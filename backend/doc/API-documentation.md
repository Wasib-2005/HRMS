# HRMS API Documentation

Base URL:

```text
http://localhost:5000
```

All custom application endpoints are mounted below `/api`. The server also exposes Better Auth routes below `/api/auth/*`.

## Authentication

Session-based authentication is provided by Better Auth. Send the session cookie with browser requests or include the credentials from the frontend client.

Protected routes validate the session with `verifyUser`. User permissions are resolved from the assigned role. The `Admin` role receives all permissions.

```http
GET /api/me
Cookie: <session-cookie>
```

## Response format

Successful responses generally use:

```json
{
  "success": true,
  "data": {}
}
```

Some auth and health endpoints return their own data shape.

Common HTTP status codes:

| Status | Meaning |
| --- | --- |
| `200` | Request succeeded |
| `201` | Resource created |
| `400` | Invalid request data |
| `401` | Missing or invalid session |
| `403` | Authenticated but not permitted |
| `404` | Resource or route not found |
| `409` | Request conflicts with current state |
| `500` | Server error |

## Health

| Method | Endpoint | Authentication | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | None | API health status |

## Authentication and profile

| Method | Endpoint | Authentication | Description |
| --- | --- | --- | --- |
| `*` | `/api/auth/*` | Better Auth | Better Auth login, session, and account handlers |
| `GET` | `/api/me` | Session recommended | Get current user |
| `POST` | `/api/profile/password` | Required | Change current user's password |
| `POST` | `/api/setup-admin` | Public setup route | Initialize the first administrator |

## Employees

| Method | Endpoint | Permission | Description |
| --- | --- | --- | --- |
| `GET` | `/api/employees` | `readEmployeeList` | List employees |
| `GET` | `/api/employees/:id` | `readEmployee` | Get an employee |
| `GET` | `/api/employees/:id/activity` | `readEmployee` | Get employee activity |
| `POST` | `/api/employees` | `createEmployee` | Create an employee |
| `PUT` | `/api/employees/:id` | `updateEmployee` | Update an employee |
| `PUT` | `/api/employees/me` | Session | Update the current employee name |
| `DELETE` | `/api/employees/:id` | `deleteEmployee` | Delete an employee |

## Departments and assignments

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/departments` | List departments |
| `GET` | `/api/departments/recycle_bin` | List deleted departments |
| `GET` | `/api/departments/:id` | Get a department |
| `POST` | `/api/departments` | Create a department |
| `PUT` | `/api/departments/:id` | Update a department |
| `DELETE` | `/api/departments/:id` | Delete a department |
| `PATCH` | `/api/departments/:id/restore` | Restore a department |
| `GET` | `/api/department-assign/recycle_bin` | List deleted assignments |
| `POST` | `/api/department-assign/transfer` | Transfer an employee |
| `GET` | `/api/department-assign/user/:userId` | Get assignments for a user |
| `GET` | `/api/department-assign/department/:deptId` | Get users in a department |
| `GET` | `/api/department-assign` | List department assignments |
| `POST` | `/api/department-assign` | Create an assignment |
| `GET` | `/api/department-assign/:id` | Get an assignment |
| `PUT` | `/api/department-assign/:id` | Update an assignment |
| `DELETE` | `/api/department-assign/:id` | Delete an assignment |
| `PATCH` | `/api/department-assign/:id/restore` | Restore an assignment |

## Roles

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/roles` | List roles |
| `GET` | `/api/roles/recycle_bin` | List deleted roles |
| `GET` | `/api/roles/:id` | Get a role |
| `POST` | `/api/roles` | Create a role |
| `PUT` | `/api/roles/:id` | Update a role |
| `DELETE` | `/api/roles/:id` | Delete a role |
| `PATCH` | `/api/roles/:id/restore` | Restore a role |

## Attendance

| Method | Endpoint | Authentication | Description |
| --- | --- | --- | --- |
| `POST` | `/api/attendance/device-punch` | Public/M2M | Ingest a hardware device punch |
| `POST` | `/api/attendance/hardware-webhook` | Public/M2M | Hardware punch webhook alias |
| `GET` | `/api/attendance/today` | Required | Get today's attendance |
| `GET` | `/api/attendance/history` | Required | Get attendance history |
| `GET` | `/api/attendance/devices` | Required | List attendance devices |
| `GET` | `/api/attendance/roster` | Admin/HR | Get the company attendance roster |
| `POST` | `/api/attendance/live-punch` | Required | Submit a web-portal punch |
| `POST` | `/api/attendance/correction-request` | Required | Submit a time correction request |

Example live punch:

```json
{
  "punchType": "CHECK_IN"
}
```

Valid punch types are `CHECK_IN`, `CHECK_OUT`, `BREAK_START`, and `BREAK_END`.

## Tasks

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/tasks/metrics` | Get task metrics |
| `GET` | `/api/tasks` | List tasks |
| `POST` | `/api/tasks` | Create a task |
| `PATCH` | `/api/tasks/:id/toggle` | Toggle task completion |
| `DELETE` | `/api/tasks/:id` | Delete a task |

## Leave

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/leave/balances` | Get leave balances |
| `GET` | `/api/leave/my-requests` | Get the current user's requests |
| `GET` | `/api/leave/work-schedule` | Get the work schedule |
| `POST` | `/api/leave/apply` | Submit a leave request |
| `GET` | `/api/leave/all` | List all leave requests |

## Payroll

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/payroll/my-payslips` | Get the current user's payslips |
| `GET` | `/api/payroll/period/:periodKey` | Get a payslip by period key |
| `POST` | `/api/payroll/inquiry` | Submit a payroll inquiry |
| `GET` | `/api/payroll/admin/all` | List payroll records for administrators |
| `GET` | `/api/payslip/my-payslips` | Payslip alias for the current user's payslips |
| `GET` | `/api/payslip/period/:periodKey` | Payslip alias for period lookup |
| `POST` | `/api/payslip/inquiry` | Payslip alias for payroll inquiry |
| `GET` | `/api/payslip/admin/all` | Payslip alias for administrator records |

## Assets

| Method | Endpoint | Permission | Description |
| --- | --- | --- | --- |
| `GET` | `/api/assets` | `readAssetList` | List assets |
| `GET` | `/api/assets/recycle_bin` | `readAsset` | List deleted assets |
| `GET` | `/api/assets/my-assets` | `readAsset` | List current user's active assignments |
| `GET` | `/api/assets/assignments` | `readAssetList` | List all assignments |
| `POST` | `/api/assets/assign` | `assignAsset` | Assign an asset |
| `PATCH` | `/api/assets/assignments/:id/return` | `assignAsset` | Return an assigned asset |
| `PUT` | `/api/assets/assignments/:id` | `assignAsset` | Update an assignment |
| `DELETE` | `/api/assets/assignments/:id` | `assignAsset` | Delete an assignment |
| `GET` | `/api/assets/:id` | `readAsset` | Get an asset |
| `POST` | `/api/assets` | `createAsset` | Create an asset |
| `PUT` | `/api/assets/:id` | `updateAsset` | Update an asset |
| `DELETE` | `/api/assets/:id` | `deleteAsset` | Delete an asset |
| `PATCH` | `/api/assets/:id/restore` | `updateAsset` | Restore an asset |

## Holidays

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/holidays` | List holidays |
| `GET` | `/api/holidays/:id` | Get a holiday |
| `POST` | `/api/holidays` | Create a holiday |
| `POST` | `/api/holidays/many` | Create multiple holidays |
| `PUT` | `/api/holidays/:id` | Update a holiday |
| `DELETE` | `/api/holidays/:id` | Delete a holiday |

## Shifts

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/shifts` | List shifts |
| `GET` | `/api/shifts/recycle-bin` | List deleted shifts |
| `GET` | `/api/shifts/:id` | Get a shift |
| `POST` | `/api/shifts` | Create a shift |
| `POST` | `/api/shifts/many` | Create multiple shifts |
| `PUT` | `/api/shifts/:id` | Update a shift |
| `PATCH` | `/api/shifts/:id/restore` | Restore a shift |
| `DELETE` | `/api/shifts/:id` | Delete a shift |

## Settings

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/settings/system` | Get system settings |
| `PUT` | `/api/settings/system` | Update system settings |
| `GET` | `/api/settings/user` | Get current user's settings |
| `PUT` | `/api/settings/user` | Update current user's settings |

## Resignations and offboarding

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/resignations` | Submit a resignation |
| `GET` | `/api/resignations/my` | Get current user's resignations |
| `GET` | `/api/resignations` | List resignations |
| `PATCH` | `/api/resignations/:id/status` | Update resignation status |
| `PATCH` | `/api/resignations/:id/withdraw` | Withdraw a resignation |
| `GET` | `/api/offboarding` | List offboarding records |
| `POST` | `/api/offboarding` | Create an offboarding record |
| `PATCH` | `/api/offboarding/:id/checklist` | Update an offboarding checklist |

## Review, support, and reporting

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/review-queue` | List items pending review |
| `POST` | `/api/review-queue/:type/:id/process` | Approve or reject a review item |
| `DELETE` | `/api/review-queue/:type/:id` | Delete a review item |
| `POST` | `/api/help-center/tickets` | Create a support ticket |
| `GET` | `/api/help-center/tickets/my` | Get current user's tickets |
| `GET` | `/api/help-center/tickets` | List support tickets |
| `PATCH` | `/api/help-center/tickets/:id/status` | Update ticket status |
| `GET` | `/api/reports/summary` | Get the reports summary |
| `GET` | `/api/dashboard/employee-metrics` | Get employee dashboard metrics |
| `GET` | `/api/search?q=<term>` | Search across application resources |

## Audit and recycle bin

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/audit-logs` | List audit log entries |
| `GET` | `/api/audit-logs/:id` | Get an audit log entry |
| `GET` | `/api/recycle-bin` | List recycle-bin items |
| `POST` | `/api/recycle-bin/:type/:id/restore` | Restore an item |
| `DELETE` | `/api/recycle-bin/:type/:id` | Permanently delete an item |

## Error handling

JSON errors normally follow this shape:

```json
{
  "success": false,
  "message": "A human-readable error message"
}
```

Validation and middleware errors may add fields or use controller-specific messages. Unknown routes return a `404` response.
