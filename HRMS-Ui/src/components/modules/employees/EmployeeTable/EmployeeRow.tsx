"use client";

import { EmployeeRecord } from "@/types/employee.types";
import Badge from "@/components/ui/Badge";
import { Column } from "@/components/ui/DataTable";
import Can from "@/components/guards/Can";
import {
  LuBuilding2,
  LuClock,
  LuPenLine,
  LuShieldCheck,
  LuTrash2,
  LuUser,
} from "react-icons/lu";

interface EmployeeRowProps {
  t: (text: string) => string;
  locale?: string;
  canEditEmployee: boolean;
  openActivityModal: (row: EmployeeRecord) => void;
  openEditModal: (row: EmployeeRecord) => void;
  openDeleteDialog: (row: EmployeeRecord) => void;
}

export function getEmployeeColumns({
  t,
  locale,
  canEditEmployee,
  openActivityModal,
  openEditModal,
  openDeleteDialog,
}: EmployeeRowProps): Column<EmployeeRecord>[] {
  return [
    {
      header: t("ID"),
      accessorKey: "shortId",
      cell: (row) => {
        const displayId =
          row.shortId || (row._id ? row._id.slice(-6).toUpperCase() : "-");
        return (
          <span className="inline-flex items-center font-mono text-xs font-semibold tracking-wider bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200">
            #{displayId}
          </span>
        );
      },
    },
    {
      header: t("Employee"),
      cell: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-slate-100 text-[#0084f4] flex items-center justify-center font-bold text-sm border border-slate-200">
            {row.name ? row.name.charAt(0).toUpperCase() : <LuUser />}
          </div>
          <div>
            <p className="font-semibold text-slate-900 text-sm leading-tight">
              {row.name || "Employee"}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      header: t("Role"),
      accessorKey: "role",
      cell: (row) => {
        const role = row.role?.toLowerCase() || "employee";
        const roleStatus = row.roleStatus?.toLowerCase() || "active";
        let color = "bg-slate-50 text-slate-700 border-slate-200";
        if (roleStatus === "deleted") {
          color = "bg-rose-50 text-rose-700 border-rose-200";
        } else if (roleStatus === "disabled" || roleStatus === "inactive") {
          color = "bg-amber-50 text-amber-700 border-amber-200";
        } else {
          if (role === "admin") color = "bg-purple-50 text-purple-700 border-purple-200";
          if (role === "hr") color = "bg-indigo-50 text-indigo-700 border-indigo-200";
          if (role === "employee") color = "bg-sky-50 text-sky-700 border-sky-200";
        }

        const statusSuffix =
          roleStatus === "deleted"
            ? ` (${t("deleted")})`
            : roleStatus === "disabled" || roleStatus === "inactive"
              ? ` (${t("disabled")})`
              : "";

        return (
          <span
            title={
              roleStatus === "deleted"
                ? t("This role has been deleted")
                : roleStatus === "disabled" || roleStatus === "inactive"
                  ? t("This role is disabled")
                  : undefined
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${color}`}
          >
            <LuShieldCheck className="text-[11px]" />
            <span className={roleStatus === "deleted" ? "line-through" : undefined}>
              {role}
            </span>
            {statusSuffix && (
              <span className="text-[10px] font-semibold opacity-80">
                {statusSuffix}
              </span>
            )}
          </span>
        );
      },
    },
    {
      header: t("Department"),
      cell: (row) => {
        const dept = row.department;
        if (!dept) {
          return <span className="text-xs text-slate-400 italic">{t("Unassigned")}</span>;
        }
        return (
          <div className="flex items-center gap-1.5 text-xs text-slate-700">
            <LuBuilding2 className="text-slate-400 text-xs shrink-0" />
            <span className="font-medium">{dept.name}</span>
            {dept.dept_id && (
              <span className="text-[10px] bg-slate-100 text-slate-500 px-1 rounded border border-slate-200">
                {dept.dept_id}
              </span>
            )}
          </div>
        );
      },
    },
    {
      header: t("Shift Schedule"),
      cell: (row) => {
        const shift = row.shift;
        if (!shift) {
          return <span className="text-xs text-slate-400 italic">{t("Default")}</span>;
        }
        return (
          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <LuClock className="text-slate-400 text-xs" />
            <span>{shift.shiftTitle || t("Standard")}</span>
            <span className="text-[10px] text-slate-400">
              ({shift.startAt} - {shift.endAt})
            </span>
          </div>
        );
      },
    },
    {
      header: t("Status"),
      accessorKey: "status",
      cell: (row) => <Badge status={row.status || "active"} />,
    },
    {
      header: t("Joined Date"),
      cell: (row) => (
        <span className="text-xs text-slate-500">
          {row.createdAt ? new Date(row.createdAt).toLocaleDateString(locale) : "-"}
        </span>
      ),
    },
    {
      header: t("Actions"),
      cell: (row) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openActivityModal(row)}
            className="px-2 py-1 text-xs font-medium rounded-lg border border-sky-200 text-sky-600 hover:bg-sky-50 transition"
            title={t("View employee profile and complete activity statistics")}
          >
            {t("Activity")}
          </button>
          {canEditEmployee && (
            <button
              type="button"
              onClick={() => openEditModal(row)}
              className="p-1.5 text-slate-500 hover:text-[#0084f4] hover:bg-sky-50 rounded-lg transition"
              title={t("Edit Employee")}
            >
              <LuPenLine className="text-sm" />
            </button>
          )}
          <Can permission="deleteEmployee">
            <button
              onClick={() => openDeleteDialog(row)}
              className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
              title={t("Deactivate Account")}
            >
              <LuTrash2 className="text-sm" />
            </button>
          </Can>
        </div>
      ),
    },
  ];
}
