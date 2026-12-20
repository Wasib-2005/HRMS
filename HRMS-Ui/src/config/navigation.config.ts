import {
  LuLayoutGrid,
  LuUser,
  LuUsers,
  LuCalendarCheck,
  LuBadgeDollarSign,
  LuPlaneTakeoff,
  LuSlidersHorizontal,
  LuSettings,
  LuCircleHelp,
  LuListTodo,
  LuReceipt,
  LuCalendarPlus,
  LuDoorOpen,
  LuShieldCheck,
  LuBuilding2,
  LuHistory,
  LuFileText,
  LuClock,
  LuTrash2,
  LuLaptop,
} from "react-icons/lu";
import type { AppRole } from "@/types/auth.types";

export interface NavItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  allowedRoles: AppRole[] | ["*"];
  sectionTitle?: string;
  permission?: string;
  badge?: number | string;
}

export interface NavSection {
  sectionTitle?: string;
  items: NavItem[];
}

export const ROLE_OVERVIEW_MENUS: Record<AppRole, NavItem[]> = {
  hr: [
    { title: "Dashboard", href: "/dashboard", icon: LuLayoutGrid, allowedRoles: ["hr"], sectionTitle: "Overview" },
    { title: "Employees", href: "/employees", icon: LuUser, allowedRoles: ["hr"], permission: "readEmployeeList", sectionTitle: "People" },
    { title: "Review queue", href: "/review-queue", icon: LuSlidersHorizontal, allowedRoles: ["hr"], sectionTitle: "Operations" },
    { title: "Attendance", href: "/attendance", icon: LuCalendarCheck, allowedRoles: ["hr"], sectionTitle: "Operations" },
    { title: "Leave management", href: "/leave-policy", icon: LuCalendarCheck, allowedRoles: ["hr"], permission: "manageLeaveBalance", sectionTitle: "Operations" },
    { title: "Payroll", href: "/payroll", icon: LuBadgeDollarSign, allowedRoles: ["hr"], sectionTitle: "Operations" },
    { title: "Offboarding", href: "/offboarding", icon: LuPlaneTakeoff, allowedRoles: ["hr"], sectionTitle: "Operations" },
    { title: "Reports", href: "/reports", icon: LuFileText, allowedRoles: ["hr"], sectionTitle: "Reports" },
  ],
  employee: [
    { title: "Dashboard", href: "/dashboard", icon: LuLayoutGrid, allowedRoles: ["employee"], sectionTitle: "Overview" },
    { title: "Task List", href: "/tasks", icon: LuListTodo, allowedRoles: ["employee"], badge: 12, sectionTitle: "My work" },
    { title: "Attendance", href: "/attendance", icon: LuCalendarCheck, allowedRoles: ["employee"], sectionTitle: "My work" },
    { title: "Leave Request", href: "/leave-request", icon: LuCalendarPlus, allowedRoles: ["employee"], sectionTitle: "My work" },
    { title: "Payslip", href: "/payslip", icon: LuReceipt, allowedRoles: ["employee"], sectionTitle: "My work" },
    { title: "Resignation", href: "/resignation", icon: LuDoorOpen, allowedRoles: ["employee"], sectionTitle: "My work" },
  ],
  admin: [
    { title: "Dashboard", href: "/dashboard", icon: LuLayoutGrid, allowedRoles: ["admin"], sectionTitle: "Overview" },
    { title: "User management", href: "/employees", icon: LuUsers, allowedRoles: ["admin"], permission: "readEmployeeList", sectionTitle: "People & access" },
    { title: "Roles & permissions", href: "/roles", icon: LuShieldCheck, allowedRoles: ["admin"], permission: "readRoleList", sectionTitle: "People & access" },
    { title: "Organization", href: "/departments", icon: LuBuilding2, allowedRoles: ["admin"], permission: "readDepartmentList", sectionTitle: "Organization" },
    { title: "Work schedules", href: "/shifts", icon: LuClock, allowedRoles: ["admin"], permission: "readShift", sectionTitle: "Organization" },
    { title: "Holiday calendar", href: "/holidays", icon: LuCalendarCheck, allowedRoles: ["admin"], permission: "readHolidayList", sectionTitle: "Organization" },
    { title: "Company assets", href: "/assets", icon: LuLaptop, allowedRoles: ["admin"], permission: "readAssetList", sectionTitle: "Organization" },
    { title: "Leave management", href: "/leave-policy", icon: LuCalendarCheck, allowedRoles: ["admin"], permission: "manageLeaveBalance", sectionTitle: "Organization" },
    { title: "Review queue", href: "/review-queue", icon: LuSlidersHorizontal, allowedRoles: ["admin"], sectionTitle: "Administration" },
    { title: "Payroll", href: "/payroll", icon: LuBadgeDollarSign, allowedRoles: ["admin"], sectionTitle: "Administration" },
    { title: "Recycle bin", href: "/admin/recycle-bin", icon: LuTrash2, allowedRoles: ["admin"], sectionTitle: "Administration" },
    { title: "Audit log", href: "/audit-log", icon: LuHistory, allowedRoles: ["admin"], sectionTitle: "Administration" },
    { title: "System Settings", href: "/system-settings", icon: LuSlidersHorizontal, allowedRoles: ["admin"], sectionTitle: "Administration" },
  ],
};

export const ACCOUNT_MENU: NavItem[] = [
  { title: "Profile", href: "/profile", icon: LuUser, allowedRoles: ["*"] },
  { title: "Settings", href: "/settings", icon: LuSettings, allowedRoles: ["*"] },
];

export const SUPPORT_MENU: NavItem[] = [
  { title: "Help center", href: "/help-center", icon: LuCircleHelp, allowedRoles: ["*"] },
];
