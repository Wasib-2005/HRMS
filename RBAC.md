# Role-Based Access Control (RBAC)

HRMS combines named system roles with permission flags. Authentication identifies the user; the API then loads the user's role and checks each protected route. Client-side navigation and page guards improve UX, but server authorization remains authoritative.

## System roles

| Role | Intended use | Typical access |
| --- | --- | --- |
| **admin** | System and organization administration | Full system access through all 43 permissions, which cannot be changed in the app |
| **hr** | Human-resources operations | Employee and operational workflows, leave management, attendance, payroll, reports, and review queue |
| **employee** | Self-service | Own profile and work information, attendance, leave requests/history, tasks, payslips, and resignation workflows |

These lowercase names are reserved system roles. New role names are normalized to lowercase. Custom roles can be created for other access profiles. Existing case variants continue to resolve until the normalization migration is run. A user's role is assigned through employee administration or the admin provisioning command.

## Permission groups

The role editor exposes the following permission groups:

- **Employees:** `readEmployeeList`, `readEmployee`, `createEmployee`, `updateEmployee`, `deleteEmployee`
- **Roles:** `readRoleList`, `readRole`, `createRole`, `updateRole`, `deleteRole`, `restoreRole`
- **Departments:** `readDepartmentList`, `readDepartment`, `createDepartment`, `updateDepartment`, `deleteDepartment`, `restoreDepartment`
- **Assets:** `readAssetList`, `assignAsset`, `createAsset`, `readAsset`, `updateAsset`, `deleteAsset`, `restoreAsset`
- **Holidays:** `readHolidayList`, `readHoliday`, `createHoliday`, `updateHoliday`, `deleteHoliday`, `restoreHoliday`
- **Department Assignments:** `assignDepartment`, `transferDepartment`, `readDepartmentAssignList`, `readDepartmentAssign`, `updateDepartmentAssign`, `deleteDepartmentAssign`, `restoreDepartmentAssign`
- **Shifts:** `readShift`, `createShift`, `updateShift`, `deleteShift`, `restoreShift`
- **Leave policy:** `manageLeaveBalance`

The permission catalogue is defined by the server; clients cannot introduce arbitrary permission keys.

## Default role behavior

When system roles are initialized, `admin` receives all 43 supported permissions and those permissions are locked; `hr` receives the supported operational permissions except role/system-settings/recycle-bin permissions, and `employee` receives a limited set of self-service read permissions.

The `pnpm createAdmin` command creates the lowercase `admin` role if no active `admin` role exists. Existing role settings are not silently overwritten. First-time role initialization may create the default `hr` and `employee` roles when an administrator loads the role list. Run `pnpm normalizeRoles` after backing up an existing database; the command aborts without writing if non-deleted role names collide after lowercasing.

## Important route-level rules

- Role creation, update, deletion, and restore are `admin`-only and also check the corresponding role permission.
- Anyone with `updateEmployee` can set an employee's temporary password. This revokes all active sessions and requires a password change at next sign-in; the same permission allows resetting one's own password.
- Leave-policy updates require `manageLeaveBalance`; the API only allows `admin` or `hr` to retrieve organization-wide leave requests.
- The review queue and review actions are restricted to `admin` and `hr`.
- Some self-service operations require only authentication and scope records to the current user.
- Custom APIs are mounted under `/api`; route code and server permission middleware define the exact access rule for each operation.

See [LEAVE-MANAGEMENT.md](LEAVE-MANAGEMENT.md) for leave-specific access and workflow behavior. When changing authorization, update both route checks and any related permission catalogue/defaults; never rely only on frontend visibility.
