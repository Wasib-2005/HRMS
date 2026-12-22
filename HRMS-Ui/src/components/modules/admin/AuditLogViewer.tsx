"use client";

import { useCallback, useState } from "react";
import { auditLogService } from "@/services/auditLog.service";
import { AuditLogRecord } from "@/types/auditLog.types";
import Modal from "@/components/ui/Modal";
import {
  LuHistory,
  LuSearch,
  LuFilter,
  LuRefreshCw,
  LuCalendar,
  LuUser,
  LuShieldCheck,
  LuEye,
  LuFileText,
} from "react-icons/lu";
import { useLanguage } from "@/context/LanguageContext";
import { usePaginatedData } from "@/hooks/usePaginatedData";
import PaginationControls from "@/components/ui/PaginationControls";

const ACTION_LABELS: Record<string, string> = {
  EMPLOYEE_CREATED: "Create employee",
  EMPLOYEE_UPDATED: "Update employee",
  EMPLOYEE_DEACTIVATED: "Deactivate employee",
  EMPLOYEE_ACTIVATED: "Activate employee",
  EMPLOYEE_TRANSFERRED: "Transfer employee",
  ROLE_CREATED: "Create role",
  ROLE_UPDATED: "Update role",
  ROLE_DELETED: "Delete role",
  ROLE_RESTORED: "Restore role",
  DEPARTMENT_CREATED: "Create department",
  DEPARTMENT_UPDATED: "Update department",
  DEPARTMENT_DELETED: "Delete department",
  SHIFT_CREATED: "Create shift",
  SHIFT_UPDATED: "Update shift",
  SHIFT_DELETED: "Delete shift",
  HOLIDAY_CREATED: "Create holiday",
  ASSET_CREATED: "Create asset",
  ASSET_DELETED: "Delete asset",
  SIGN_IN_SUCCESS: "Sign in successful",
  SIGN_IN_FAILURE: "Sign in failed",
};

const RESOURCE_LABELS: Record<string, string> = {
  assetassign: "Asset assignment",
  "asset-assign": "Asset assignment",
  departmentassign: "Department assignment",
  "department-assign": "Department assignment",
  "review-queue": "Review item",
  "recycle-bin": "Recycle bin item",
  "audit-logs": "Audit log",
  "help-center": "Support ticket",
  offboarding: "Offboarding workflow",
};

const ROUTE_ACTIONS: Record<string, (entity: string) => string> = {
  activate: (entity) => `Activate ${entity}`,
  apply: (entity) => `Submit ${entity}`,
  assign: (entity) => `Assign ${entity} to employee`,
  deactivate: (entity) => `Deactivate ${entity}`,
  process: (entity) => `Process ${entity}`,
  reject: (entity) => `Reject ${entity}`,
  restore: (entity) => `Restore ${entity}`,
  return: (entity) => `Return ${entity}`,
  submit: (entity) => `Submit ${entity}`,
  toggle: (entity) => `Update ${entity} status`,
  transfer: (entity) => `Transfer ${entity}`,
  "temporary-password": () => "Reset employee temporary password",
};

function getString(value: unknown) {
  return typeof value === "string" ? value : "";
}

function getRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined;
}

function humanizeResource(value: string) {
  const key = value.trim().toLowerCase();
  if (!key) return "Record";
  if (RESOURCE_LABELS[key]) return RESOURCE_LABELS[key];

  const words = value
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .toLowerCase()
    .trim();
  const singular = words.endsWith("ies")
    ? `${words.slice(0, -3)}y`
    : words.endsWith("s") && !words.endsWith("ss")
      ? words.slice(0, -1)
      : words;
  return singular.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getAuditPresentation(log: AuditLogRecord) {
  const details = log.details ?? {};
  const action = log.action.trim();
  let method = getString(details.method).toUpperCase();
  let path = getString(details.path);
  const actionRouteMatch = action.match(/^(?:DENIED\s+)?(POST|PUT|PATCH|DELETE)\s+(.+)$/i);
  if (!method && actionRouteMatch) method = actionRouteMatch[1].toUpperCase();
  if (!path && actionRouteMatch) path = actionRouteMatch[2];

  const segments = path
    .split(/[?#]/, 1)[0]
    .split("/")
    .filter(Boolean);
  if (segments[0]?.toLowerCase() === "api") segments.shift();

  const isDenied = action.startsWith("DENIED ") || details.outcome === "denied";
  const assignment = getRecord(details.assignment);
  const assignmentType = getString(assignment?.type);
  const assignmentItemId = getString(assignment?.itemId);
  const assignmentEmployeeId = getString(assignment?.employeeId);
  const assignmentFromId = getString(assignment?.fromId);
  const assignmentToId = getString(assignment?.toId);

  let entityToken = segments[0] || log.targetResource || "record";
  let targetId = "";
  let resourceLabel = humanizeResource(entityToken);

  if (segments[0] === "recycle-bin" && segments[1]) {
    entityToken = segments[1];
    targetId = segments[2] || "";
    resourceLabel = humanizeResource(entityToken);
  } else if (segments[0] === "assets" && ["assign", "assignments"].includes(segments[1] || "")) {
    entityToken = "asset";
    resourceLabel = "Asset assignment";
    if (segments[1] === "assignments") targetId = segments[2] || "";
  } else if (segments[0] === "department-assign") {
    entityToken = "department";
    resourceLabel = "Department assignment";
    if (/^[a-f\d]{24}$/i.test(segments[1] || "")) targetId = segments[1];
  } else if (segments[0] === "review-queue" && segments[1]) {
    entityToken = segments[1];
    resourceLabel = `${humanizeResource(entityToken)} review item`;
    targetId = segments[2] || "";
  } else if (/^[a-f\d]{24}$/i.test(segments[1] || "")) {
    targetId = segments[1];
  }

  const operation = segments.length > 1
    ? ROUTE_ACTIONS[segments[segments.length - 1]] || ROUTE_ACTIONS[segments[1]]
    : undefined;
  let actionLabel =
    ACTION_LABELS[action] ||
    (operation
      ? operation(humanizeResource(entityToken).toLowerCase())
      : method
        ? `${({
            POST: "Create",
            PUT: "Update",
            PATCH: "Update",
            DELETE: "Delete",
          } as Record<string, string>)[method] || "Change"} ${humanizeResource(entityToken).toLowerCase()}`
        : humanizeResource(action));

  if (!assignmentType && segments[0] === "department-assign") {
    actionLabel = segments[1] === "transfer"
      ? "Transfer employee department"
      : "Assign department to employee";
  }

  if (assignmentType) {
    const itemLabel = humanizeResource(assignmentType);
    if (assignmentFromId || assignmentToId) {
      actionLabel = "Transfer employee department";
      resourceLabel = [
        assignmentEmployeeId ? `Employee (${assignmentEmployeeId})` : "Employee",
        assignmentFromId ? `From department (${assignmentFromId})` : "",
        assignmentToId ? `To department (${assignmentToId})` : "",
      ].filter(Boolean).join(" → ");
    } else {
      actionLabel = `Assign ${itemLabel.toLowerCase()} to employee`;
      resourceLabel = [
        assignmentItemId ? `${itemLabel} (${assignmentItemId})` : itemLabel,
        assignmentEmployeeId ? `Employee (${assignmentEmployeeId})` : "Employee",
      ].join(" → ");
    }
  } else if (targetId) {
    resourceLabel = `${resourceLabel} (${targetId})`;
  } else if (log.targetId && /^[a-f\d]{24}$/i.test(log.targetId)) {
    resourceLabel = `${resourceLabel} (${log.targetId})`;
  }

  return {
    action: isDenied ? `Denied: ${actionLabel}` : actionLabel,
    resource: resourceLabel,
  };
}

export default function AuditLogViewer() {
  const { t, language } = useLanguage();
  const locale = language === "bn" ? "bn-BD" : undefined;
  // Filters
  const [searchEmail, setSearchEmail] = useState("");
  const [appliedSearchEmail, setAppliedSearchEmail] = useState("");
  const [selectedAction, setSelectedAction] = useState("all");
  const [selectedResource, setSelectedResource] = useState("all");

  // Selected for Details Modal
  const [selectedLog, setSelectedLog] = useState<AuditLogRecord | null>(null);
  const selectedPresentation = selectedLog ? getAuditPresentation(selectedLog) : null;

  const fetchAuditPage = useCallback(async (page: number, limit: number) => {
    const response = await auditLogService.getAll({
      page,
      limit,
      actorEmail: appliedSearchEmail || undefined,
      action: selectedAction !== "all" ? selectedAction : undefined,
      targetResource: selectedResource !== "all" ? selectedResource : undefined,
    });
    return response;
  }, [appliedSearchEmail, selectedAction, selectedResource]);
  const {
    data: logs,
    loading,
    error: loadError,
    reload: loadAuditLogs,
    page,
    pageSize,
    displayTotalPages,
    goToPage,
    setPageSize,
  } = usePaginatedData(fetchAuditPage);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedSearchEmail(searchEmail);
  };

  const getActionBadge = (log: AuditLogRecord, presentation = getAuditPresentation(log)) => {
    const action = `${log.action} ${presentation.action}`.toUpperCase();
    let classes = "bg-slate-100 text-slate-700 border-slate-200";
    if (action.includes("DENIED") || action.includes("FAILURE")) {
      classes = "bg-rose-50 text-rose-700 border-rose-200";
    } else if (action.includes("CREATE") || action.includes("ASSIGN")) {
      classes = "bg-emerald-50 text-emerald-700 border-emerald-200";
    } else if (action.includes("UPDATE") || action.includes("TRANSFER")) {
      classes = "bg-sky-50 text-sky-700 border-sky-200";
    } else if (action.includes("DEACTIVATE") || action.includes("DELETE")) {
      classes = "bg-rose-50 text-rose-700 border-rose-200";
    } else if (action.includes("RESTORE")) {
      classes = "bg-indigo-50 text-indigo-700 border-indigo-200";
    }

    return (
      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-sm font-semibold border ${classes}`}>
        {t(presentation.action)}
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-950 tracking-tight">
            {t("Security & Audit Logs")}
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
            {t("Review administrative changes, security events, and user activity.")}
          </p>
        </div>

        {loadError && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {t(loadError)}
          </p>
        )}

        <button
          onClick={loadAuditLogs}
          className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition shadow-2xs self-start sm:self-auto"
        >
          <LuRefreshCw className={`text-xs ${loading ? "animate-spin" : ""}`} />
          <span className="text-sm">{t("Refresh Logs")}</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="relative flex-1">
          <LuSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
          <input
            type="text"
            value={searchEmail}
            onChange={(e) => setSearchEmail(e.target.value)}
            placeholder={t("Search by administrator email...")}
            className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-500 focus:border-[#0084f4] focus:outline-none focus:ring-1 focus:ring-[#0084f4]"
          />
        </form>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Action Filter */}
          <select
            value={selectedAction}
            onChange={(e) => setSelectedAction(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-[#0084f4] focus:outline-none"
          >
            <option value="all">{t("All Actions")}</option>
            <option value="EMPLOYEE_CREATED">EMPLOYEE_CREATED</option>
            <option value="EMPLOYEE_UPDATED">EMPLOYEE_UPDATED</option>
            <option value="EMPLOYEE_DEACTIVATED">EMPLOYEE_DEACTIVATED</option>
            <option value="EMPLOYEE_TRANSFERRED">EMPLOYEE_TRANSFERRED</option>
            <option value="ROLE_CREATED">ROLE_CREATED</option>
            <option value="DEPARTMENT_CREATED">DEPARTMENT_CREATED</option>
            <option value="SIGN_IN_SUCCESS">SIGN_IN_SUCCESS</option>
            <option value="SIGN_IN_FAILURE">SIGN_IN_FAILURE</option>
          </select>

          {/* Resource Filter */}
          <select
            value={selectedResource}
            onChange={(e) => setSelectedResource(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-[#0084f4] focus:outline-none"
          >
            <option value="all">{t("All Target Resources")}</option>
            <option value="Employee">{t("Employee")}</option>
            <option value="Role">{t("Role")}</option>
            <option value="Department">{t("Department")}</option>
            <option value="Shift">{t("Shift")}</option>
            <option value="Asset">{t("Asset")}</option>
          </select>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
        {loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-600">
            <span className="loading loading-spinner text-[#0084f4]"></span>
            <span className="text-xs font-medium">{t("Loading audit logs...")}</span>
          </div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center justify-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-300 flex items-center justify-center text-2xl mb-3 border border-slate-100">
              <LuHistory />
            </div>
            <p className="text-base font-semibold text-slate-800">{t("No audit logs recorded yet.")}</p>
            <p className="mt-1 max-w-sm text-sm leading-6 text-slate-600">
              {t("All employee creations, transfers, deactivations, and role modifications will appear here.")}
            </p>
          </div>
        ) : (
          <div className="overflow-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-600">
                  <th className="px-5 py-4">{t("Timestamp")}</th>
                  <th className="px-5 py-4">{t("Actor")}</th>
                  <th className="px-5 py-4">{t("Action")}</th>
                  <th className="px-5 py-4">{t("Resource")}</th>
                  <th className="px-5 py-4 text-right">{t("Details")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {logs.map((log) => {
                  const presentation = getAuditPresentation(log);
                  return (
                    <tr key={log._id} className="transition-colors hover:bg-slate-50">
                      <td className="whitespace-nowrap px-5 py-4 font-mono text-xs text-slate-600">
                        {new Date(log.createdAt).toLocaleString(locale)}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-slate-100 text-[#0084f4] flex items-center justify-center text-[10px] font-bold">
                            {log.actorEmail ? log.actorEmail.charAt(0).toUpperCase() : <LuUser />}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800">{log.actorEmail}</p>
                            <span className="text-xs font-medium text-slate-500">
                              {t("Role")}: {log.actorRole?.toLowerCase() || t("admin")}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        {getActionBadge(log, presentation)}
                      </td>
                      <td className="px-5 py-4">
                        <span className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-sm font-medium text-slate-800">
                          {presentation.resource}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => setSelectedLog(log)}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-[#0084f4] transition hover:bg-sky-50"
                        >
                          <LuEye className="text-sm" />
                          <span>{t("Inspect")}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <PaginationControls
        page={page}
        pageSize={pageSize}
        totalPages={displayTotalPages}
        isLoading={loading}
        hasError={Boolean(loadError)}
        onRetry={loadAuditLogs}
        onPageChange={goToPage}
        onPageSizeChange={setPageSize}
      />

      {/* Inspect Details Modal */}
      <Modal
        isOpen={!!selectedLog}
        onClose={() => setSelectedLog(null)}
        title={t("Audit Event Details")}
        maxWidth="lg"
      >
        {selectedLog && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-100">
              <div>
                <p className="text-xs font-semibold uppercase text-slate-600">{t("Action")}</p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {t(selectedPresentation?.action || "")}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-slate-600">{t("Resource")}</p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {selectedPresentation?.resource}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-slate-600">{t("Actor")}</p>
                <p className="mt-1 text-sm font-medium text-slate-900">{selectedLog.actorEmail}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-slate-600">{t("Timestamp")}</p>
                <p className="mt-1 text-sm font-medium text-slate-900">
                  {new Date(selectedLog.createdAt).toLocaleString(locale)}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                <LuFileText className="text-slate-400" />
                <span>{t("Payload Details & Metadata:")}</span>
              </p>
              <pre className="max-h-60 overflow-x-auto rounded-xl bg-slate-900 p-4 font-mono text-sm leading-relaxed text-slate-100">
                {JSON.stringify(selectedLog.details || {}, null, 2)}
              </pre>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedLog(null)}
                className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-200"
              >
                {t("Close")}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

