"use client";

import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import reportsService, { ReportsSummary } from "@/services/reports.service";

export default function ReportsPage() {
  const [summary, setSummary] = useState<ReportsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    reportsService
      .getSummary()
      .then((res) => {
        if (res.data) setSummary(res.data);
      })
      .catch(() => {
        setError("Failed to load reports. Admin access is required.");
      })
      .finally(() => setLoading(false));
  }, []);

  const handleExportCsv = () => {
    if (!summary) return;
    const rows = [
      ["Metric", "Value"],
      ["Total Employees", String(summary.headcount.totalEmployees)],
      ["Active Employees", String(summary.headcount.activeEmployees)],
      ["Total Departments", String(summary.headcount.totalDepartments)],
      ["Pending Leave Requests", String(summary.leave.pendingRequests)],
      ["Approved Leave Requests", String(summary.leave.approvedRequests)],
      ["Total Resignations", String(summary.turnover.totalResignations)],
      ["Approved Resignations", String(summary.turnover.approvedResignations)],
      ["Turnover Rate (%)", String(summary.turnover.turnoverRatePercent)],
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hrms-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <Helmet>
        <title>Reports | EuITSols HRMS</title>
      </Helmet>

      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Reports</h2>
            <p className="text-xs text-slate-500">
              Headcount analytics, leave summaries, and turnover metrics
            </p>
          </div>

          {summary && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800"
            >
              Export CSV
            </button>
          )}
        </div>

        {error && (
          <div className="px-4 py-3 rounded-xl text-sm border bg-red-50 border-red-200 text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center text-sm text-slate-500">
            Generating reports...
          </div>
        ) : summary ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
              <p className="text-xs font-medium text-slate-500 uppercase">Headcount</p>
              <p className="text-2xl font-bold text-slate-900">
                {summary.headcount.totalEmployees}
              </p>
              <p className="text-xs text-slate-600">
                Active: {summary.headcount.activeEmployees} • Departments:{" "}
                {summary.headcount.totalDepartments}
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
              <p className="text-xs font-medium text-slate-500 uppercase">Leave Activity</p>
              <p className="text-2xl font-bold text-slate-900">
                {summary.leave.approvedRequests}
              </p>
              <p className="text-xs text-slate-600">
                Approved • Pending: {summary.leave.pendingRequests}
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
              <p className="text-xs font-medium text-slate-500 uppercase">Turnover Rate</p>
              <p className="text-2xl font-bold text-slate-900">
                {summary.turnover.turnoverRatePercent}%
              </p>
              <p className="text-xs text-slate-600">
                Approved Resignations: {summary.turnover.approvedResignations} /{" "}
                {summary.turnover.totalResignations}
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}
