"use client";

import { useEffect, useState } from "react";
import { holidayService } from "@/services/holiday.service";
import { HolidayInterface } from "@/types/holiday.types";
import DataTable, { Column } from "@/components/common/DataTable";
import Can from "@/components/guards/Can";
import { FaPlus, FaCalendarDay } from "react-icons/fa6";

export default function HolidayTable() {
  const [holidays, setHolidays] = useState<HolidayInterface[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const loadHolidays = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await holidayService.getAll();
      setHolidays(res?.data || []);
    } catch (error) {
      setHolidays([]);
      setLoadError(error instanceof Error ? error.message : "Unable to load holidays.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHolidays();
  }, []);

  const columns: Column<HolidayInterface>[] = [
    {
      header: "Holiday (English / বাংলা)",
      cell: (row) => (
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-rose-50 text-rose-600">
            <FaCalendarDay className="text-sm" />
          </div>
          <div>
            <p className="font-semibold text-slate-900">{row.titleEn}</p>
            <p className="text-xs text-slate-400 font-sans">{row.titleBn}</p>
          </div>
        </div>
      ),
    },
    {
      header: "Type",
      accessorKey: "type",
      cell: (row) => (
        <span className="capitalize text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
          {row.type}
        </span>
      ),
    },
    {
      header: "Dates",
      cell: (row) => (
        <span className="text-xs font-mono">
          {new Date(row.startDate).toLocaleDateString()} — {new Date(row.endDate).toLocaleDateString()}
        </span>
      ),
    },
    {
      header: "Notes",
      accessorKey: "notes",
      cell: (row) => <span className="text-xs text-slate-400">{row.notes || "-"}</span>,
    },
    {
      header: "Actions",
      cell: (row) => (
        <div className="flex items-center gap-2">
          <Can permission="updateHoliday">
            <button
              type="button"
              onClick={() => openEditHoliday(row)}
              className="px-2.5 py-1 rounded-lg text-xs font-medium border border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              Edit
            </button>
          </Can>
          <Can permission="deleteHoliday">
            <button
              type="button"
              onClick={() => handleDeleteHoliday(row._id)}
              className="px-2.5 py-1 rounded-lg text-xs font-medium border border-red-200 text-red-600 hover:bg-red-50"
            >
              Delete
            </button>
          </Can>
        </div>
      ),
    },
  ];

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingHolidayId, setEditingHolidayId] = useState<string | null>(null);
  const [titleEn, setTitleEn] = useState("");
  const [type, setType] = useState("national");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const openEditHoliday = (holiday: HolidayInterface) => {
    setEditingHolidayId(holiday._id);
    setTitleEn((holiday as any).titleEn || (holiday as any).title || "");
    setType((holiday as any).type || "national");
    setStartDate(new Date(holiday.startDate).toISOString().slice(0, 10));
    setEndDate(new Date(holiday.endDate).toISOString().slice(0, 10));
    setNotes(holiday.notes || "");
    setFormError("");
    setIsModalOpen(true);
  };

  const handleDeleteHoliday = async (id: string) => {
    await holidayService.delete(id);
    const res = await holidayService.getAll();
    if (res.data) setHolidays(res.data);
  };

  const handleSaveHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError("");
    try {
      const payload = {
        titleEn: titleEn.trim(),
        type,
        startDate,
        endDate,
        notes: notes.trim(),
      } as any;
      if (editingHolidayId) {
        await holidayService.update(editingHolidayId, payload);
      } else {
        await holidayService.create(payload);
      }
      setTitleEn("");
      setType("national");
      setStartDate("");
      setEndDate("");
      setNotes("");
      setEditingHolidayId(null);
      setIsModalOpen(false);
      const res = await holidayService.getAll();
      if (res.data) setHolidays(res.data);
    } catch (err: any) {
      setFormError(
        err?.response?.data?.message || err?.message || "Failed to save holiday."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Holiday Calendar</h2>
          <p className="text-xs text-slate-500">Official company and national holidays</p>
        </div>

        <Can permission="createHoliday">
          <button
            type="button"
            onClick={() => {
              setEditingHolidayId(null);
              setTitleEn("");
              setType("national");
              setStartDate("");
              setEndDate("");
              setNotes("");
              setFormError("");
              setIsModalOpen(true);
            }}
            className="flex items-center gap-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs transition"
          >
            <FaPlus className="text-xs" />
            Add Holiday
          </button>
        </Can>
      </div>

      {loadError && <p role="alert" className="text-xs text-red-700">{loadError}</p>}
      <DataTable columns={columns} data={holidays} isLoading={loading} emptyMessage="No holidays scheduled." />

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              {editingHolidayId ? "Edit Holiday" : "Add Holiday"}
            </h3>
            {formError && (
              <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">{formError}</p>
            )}
            <form onSubmit={handleSaveHoliday} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  placeholder="e.g. Independence Day"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
                <select
                  required
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                >
                  <option value="national">National</option>
                  <option value="company">Company</option>
                  <option value="religious">Religious</option>
                  <option value="optional">Optional</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">End Date</label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional notes"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-2 rounded-lg text-xs font-medium border border-slate-300 text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-50"
                >
                  {submitting ? "Saving..." : editingHolidayId ? "Save Changes" : "Add Holiday"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
