"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import offboardingService, {
  OffboardingChecklist,
  OffboardingRecord,
} from "@/services/offboarding.service";

const CHECKLIST_LABELS: { key: keyof OffboardingChecklist; label: string }[] = [
  { key: "assetsReturned", label: "Assets Returned" },
  { key: "finalPayrollSettled", label: "Final Payroll Settled" },
  { key: "exitInterviewCompleted", label: "Exit Interview Completed" },
  { key: "accountDeactivated", label: "Account Deactivated" },
];

export default function OffboardingPage() {
  const [records, setRecords] = useState<OffboardingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const res = await offboardingService.getAll();
      setRecords(res.data ?? []);
    } catch {
      setMessage({
        type: "error",
        text: "Failed to load offboarding records. Admin access is required.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const toggleChecklistItem = async (
    record: OffboardingRecord,
    key: keyof OffboardingChecklist
  ) => {
    const nextValue = !record.checklist[key];
    try {
      const res = await offboardingService.updateChecklist(record._id, {
        [key]: nextValue,
      });
      if (res.data) {
        setRecords((prev) =>
          prev.map((r) => (r._id === record._id ? { ...r, ...res.data } : r))
        );
      }
    } catch {
      setMessage({ type: "error", text: "Failed to update checklist." });
    }
  };

  return (
    <>
      <Helmet>
        <title>Offboarding | EuITSols HRMS</title>
      </Helmet>

      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Offboarding</h2>
          <p className="text-xs text-slate-500">
            Track exit checklists, asset returns, final payroll, and account deactivation
          </p>
        </div>

        {message && (
          <div
            className={`px-4 py-3 rounded-xl text-sm border ${
              message.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-red-50 border-red-200 text-red-700"
            }`}
          >
            {message.text}
          </div>
        )}

        {loading ? (
          <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center text-sm text-slate-500">
            Loading offboarding workflows...
          </div>
        ) : records.length === 0 ? (
          <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center text-sm text-slate-500">
            No active offboarding workflows.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {records.map((rec) => {
              const userObj =
                typeof rec.userId === "object" && rec.userId !== null
                  ? rec.userId
                  : { name: "Employee", email: "" };
              return (
                <div
                  key={rec._id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        {userObj.name}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Last working date:{" "}
                        {new Date(rec.lastWorkingDate).toLocaleDateString()}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                        rec.status === "completed"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {rec.status === "completed" ? "Completed" : "In Progress"}
                    </span>
                  </div>

                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    {CHECKLIST_LABELS.map(({ key, label }) => (
                      <label
                        key={key}
                        className="flex items-center gap-3 text-sm text-slate-700 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={rec.checklist[key]}
                          onChange={() => toggleChecklistItem(rec, key)}
                          className="rounded border-slate-300"
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
