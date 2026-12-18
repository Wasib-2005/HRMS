# HRMS

HRMS is a full-stack Human Resource Management System built with an Express and TypeScript API, MongoDB, and a Next.js frontend.

## Project structure

```text
.
├── HRMS-Server/          Express/TypeScript API
├── HRMS-Ui/              Next.js frontend
├── package.json          Root scripts and npm workspaces
└── pnpm-workspace.yaml   pnpm workspace configuration
```

## Features

- Employee and department management
- Department assignments and transfers
- Roles and permission-based access control
- Attendance, shifts, weekly offs, breaks, and corrections
- Leave requests and work schedules
- Payroll, payslips, and payroll inquiries
- Tasks and employee dashboard metrics
- Asset inventory and assignment management
- Holidays, resignations, and offboarding
- Audit logs, reporting, help-center tickets, search, and recycle bin

## Prerequisites

- Node.js 20.9 or newer
- npm 10+ or pnpm 10+
- MongoDB running locally or a MongoDB Atlas connection

## Installation

From the repository root, install all workspace dependencies:

```bash
npm install
```

Or:

```bash
pnpm install
```

## Backend configuration

Create the backend environment file:

```bash
cp HRMS-Server/.env.example HRMS-Server/.env
```

Update `HRMS-Server/.env` before starting the API:

| Variable | Description |
| --- | --- |
| `PORT` | Express port. Default: `5000` |
| `NODE_ENV` | Environment name. Default: `development` |
| `PRODUCTION` | Set to `true` for production behavior |
| `ALLOW_ORIGIN` | Comma-separated CORS origins |
| `MONGO_URI` | MongoDB connection string |
| `BETTER_AUTH_SECRET` | Random secret of at least 32 characters |
| `BETTER_AUTH_URL` | Public API URL, for example `http://localhost:5000` |
| `LOG_LEVEL` | Logging level, for example `info` |

Never commit `.env` or real credentials.

## Run locally

Start the API and frontend together:

```bash
npm run dev
```

Or:

```bash
pnpm run dev
```

The services run at:

- Frontend: http://localhost:3000
- API: http://localhost:5000
- Health check: http://localhost:5000/api/health

Run only one application:

```bash
npm run server
npm run client
```

## Create a user

Create a Better Auth user directly in MongoDB:

```bash
npm run user
```

Interactive prompts ask for the email and password and whether the account should be an admin. The script can also receive credentials:

```bash
npm run user -- -e "user@example.com" -p "Asd@1234"
```

The password must be at least 8 characters and contain at least one letter and one digit.

## Build and start

Build both applications:

```bash
npm run build
```

Start their production builds:

```bash
npm run start
```

The backend output is written to `HRMS-Server/dist`, and the frontend uses the Next.js build output.

## API overview

All custom API routes are mounted under `/api`. Authentication and permission details are available in [the API documentation](backend/doc/API-documentation.md).

Primary route groups:

| Route prefix | Area |
| --- | --- |
| `/api/auth/*` | Better Auth authentication |
| `/api/me`, `/api/profile/*`, `/api/setup-admin` | Session and profile |
| `/api/employees` | Employee records and activity |
| `/api/departments`, `/api/department-assign` | Departments and assignments |
| `/api/roles` | Roles and permissions |
| `/api/attendance` | Attendance, roster, punches, and correction requests |
| `/api/tasks` | Tasks and task metrics |
| `/api/leave` | Leave balances and requests |
| `/api/payroll`, `/api/payslip` | Payroll and payslips |
| `/api/assets` | Asset inventory and assignments |
| `/api/holidays`, `/api/shifts` | Holidays and shift scheduling |
| `/api/settings`, `/api/audit-logs` | Configuration and audit history |
| `/api/resignations`, `/api/offboarding`, `/api/review-queue` | Employee lifecycle |
| `/api/reports`, `/api/dashboard`, `/api/search` | Reporting and search |
| `/api/help-center`, `/api/recycle-bin` | Support and deleted-record recovery |
| `/api/health` | API health check |

## Package management

Install a dependency for a workspace:

```bash
npm install react-icons --workspace=hrms-ui
npm install <package-name> --workspace=hrms-server
```

With pnpm:

```bash
pnpm --filter hrms-ui add react-icons
pnpm --filter hrms-server add <package-name>
```
