"use client";

import React, { useEffect, useState } from "react";
import apiClient from "@/services/api.client";

export default function LiveAttendanceClock() {
  const [now, setNow] = useState<Date | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isCorrectionOpen, setIsCorrectionOpen] = useState(false);
  const [corrDate, setCorrDate] = useState(new Date().toISOString().slice(0, 10));
  const [corrCheckIn, setCorrCheckIn] = useState("09:00");
  const [corrCheckOut, setCorrCheckOut] = useState("17:00");
  const [corrReason, setCorrReason] = useState("");

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handlePunch = async (punchType: "CHECK_IN" | "CHECK_OUT") => {
    setBusy(true);
    setStatusMsg(null);
    try {
      await apiClient.post("/attendance/live-punch", { punchType });
      window.dispatchEvent(new Event("attendance-updated"));
      setStatusMsg(
        punchType === "CHECK_IN"
          ? "Checked in successfully."
          : "Checked out successfully."
      );
    } catch {
      setStatusMsg("Failed to record punch.");
    } finally {
      setBusy(false);
    }
  };

  const handleCorrectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatusMsg(null);
    try {
      await apiClient.post("/attendance/correction-request", {
        date: corrDate,
        requestedCheckIn: corrCheckIn,
        requestedCheckOut: corrCheckOut,
        reason: corrReason,
      });
      setIsCorrectionOpen(false);
      setCorrReason("");
      window.dispatchEvent(new Event("attendance-updated"));
      setStatusMsg("Time correction request submitted.");
    } catch {
      setStatusMsg("Failed to submit time correction request.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
      <div>
        <p className="text-xs font-medium text-slate-500 uppercase">Live Date & Time</p>
        <p className="text-2xl font-bold font-mono text-slate-900">
          {now ? now.toLocaleTimeString() : "--:--:--"}
        </p>
        <p className="text-xs text-slate-500">
          {now
            ? now.toLocaleDateString("en-US", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })
            : ""}
        </p>
        {statusMsg && <p className="text-xs text-emerald-600 mt-1">{statusMsg}</p>}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setIsCorrectionOpen(true)}
          className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold"
        >
          Request Time Correction
        </button>
      </div>

      {isCorrectionOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Time Correction Request
            </h3>
            <form onSubmit={handleCorrectionSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Date
                </label>
                <input
                  type="date"
                  required
                  value={corrDate}
                  onChange={(e) => setCorrDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Check In
                  </label>
                  <input
                    type="time"
                    value={corrCheckIn}
                    onChange={(e) => setCorrCheckIn(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Check Out
                  </label>
                  <input
                    type="time"
                    value={corrCheckOut}
                    onChange={(e) => setCorrCheckOut(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Reason
                </label>
                <textarea
                  rows={2}
                  required
                  value={corrReason}
                  onChange={(e) => setCorrReason(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCorrectionOpen(false)}
                  className="px-3 py-2 rounded-lg text-xs font-medium border border-slate-300 text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-50"
                >
                  {busy ? "Submitting..." : "Submit Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
