"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import reviewQueueService, {
  ReviewQueueItem,
  ReviewQueueItemType,
} from "@/services/reviewQueue.service";
import apiClient from "@/services/api.client";

export default function ReviewQueuePage() {
  const [items, setItems] = useState<ReviewQueueItem[]>([]);
  const [filter, setFilter] = useState<ReviewQueueItemType | "">("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    try {
      const res = await reviewQueueService.getAll(filter || undefined);
      setItems(res.data ?? []);
    } catch {
      setMessage({
        type: "error",
        text: "Failed to load leave requests. Check your HR or Admin access.",
      });
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const handleAction = async (
    item: ReviewQueueItem,
    action: "approved" | "rejected"
  ) => {
    setBusyId(item.id);
    setMessage(null);
    try {
      await reviewQueueService.process(item.type, item.id, action);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      setMessage({
        type: "success",
        text: `${item.title} ${action}.`,
      });
    } catch {
      setMessage({
        type: "error",
        text: `Failed to ${action} item.`,
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <Helmet>
        <title>Review Queue | EuITSols HRMS</title>
      </Helmet>

      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Review Queue</h2>
            <p className="text-xs text-slate-500">
              Review pending leave and resignation requests
            </p>
          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as ReviewQueueItemType | "")}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          >
            <option value="">All Pending</option>
            <option value="leave">Leave Requests</option>
            <option value="resignation">Resignations</option>
          </select>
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

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Loading review queue...
            </div>
          ) : items.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No pending items to review.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {items.map((item) => (
                <div
                  key={`${item.type}-${item.id}`}
                  className="p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700 capitalize">
                        {item.type}
                      </span>
                      <span className="text-sm font-semibold text-slate-900">
                        {item.title}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {item.requesterName}
                      {item.requesterEmail ? ` (${item.requesterEmail})` : ""}
                    </p>
                    <p className="text-xs text-slate-500">{item.details}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => handleAction(item, "approved")}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => handleAction(item, "rejected")}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={async () => {
                        setBusyId(item.id);
                        try {
                          await apiClient.delete(`/review-queue/${item.type}/${item.id}`);
                          setItems((prev) => prev.filter((i) => i.id !== item.id));
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
