"use client";

import { useEffect, useState } from "react";
import departmentService from "@/services/department.service";
import { shiftService } from "@/services/shift.service";
import { ShiftInterface } from "@/types/shift.types";
import DataTable, { Column } from "@/components/common/DataTable";
import Badge from "@/components/common/Badge";
import Can from "@/components/guards/Can";
import { FaPlus, FaClock } from "react-icons/fa6";

const DAYS = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

interface ShiftTableProps {
  myShiftOnly?: boolean;
}

export default function ShiftTable({ myShiftOnly = false }: ShiftTableProps) {
  const [shifts, setShifts] = useState<ShiftInterface[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const loadShifts = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await shiftService.getAll();
      setShifts(res?.data || []);
    } catch (error) {
      setShifts([]);
      setLoadError(error instanceof Error ? error.message : "Unable to load shifts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadShifts();
  }, []);

  const columns: Column<ShiftInterface>[] = [
    {
      header: "Shift Title",
      accessorKey: "shiftTitle",
      cell: (row) => (
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
            <FaClock className="text-sm" />
          </div>
          <span className="font-semibold text-slate-900">{row.shiftTitle}</span>
        </div>
      ),
    },
    {
      header: "Working Hours",
      cell: (row) => (
        <span className="font-mono text-xs">
          {row.startAt} — {row.endAt}
        </span>
      ),
    },
    {
      header: "Weekly Off-Day",
      cell: (row) => <span className="font-medium text-amber-600">{DAYS[row.offDay] || "None"}</span>,
    },
    {
      header: "Status",
      accessorKey: "status",
      cell: (row) => <Badge status={row.status} />,
    },
    ...(!myShiftOnly
      ? [
          {
            header: "Actions",
            cell: (row: ShiftInterface) => (
              <div className="flex items-center gap-2">
                <Can permission="updateShift">
                  <button
                    type="button"
                    onClick={() => openEditShift(row)}
                    className="px-2.5 py-1 rounded-lg text-xs font-medium border border-slate-300 text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </button>
                </Can>
                <Can permission="deleteShift">
                  <button
                    type="button"
                    onClick={() => handleDeleteShift(row._id)}
                    className="px-2.5 py-1 rounded-lg text-xs font-medium border border-red-200 text-red-600 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </Can>
              </div>
            ),
          },
        ]
      : []),
  ];

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingShiftId, setEditingShiftId] = useState<string | null>(null);
  const [shiftTitle, setShiftTitle] = useState("");
  const [startAt, setStartAt] = useState("09:00");
  const [endAt, setEndAt] = useState("17:00");
  const [department, setDepartment] = useState("");
  const [offDay, setOffDay] = useState(5);
  const [departments, setDepartments] = useState<{ _id: string; name: string }[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!myShiftOnly) {
      departmentService
        .getAll()
        .then((res) => {
          if (res.data) {
            setDepartments(res.data);
            if (res.data.length > 0 && !department) {
              setDepartment(res.data[0]._id);
            }
          }
        })
        .catch(() => {});
    }
  }, [myShiftOnly]);

  const openEditShift = (shift: ShiftInterface) => {
    setEditingShiftId(shift._id);
    setShiftTitle(shift.shiftTitle);
    setStartAt(shift.startAt);
    setEndAt(shift.endAt);
    setOffDay(shift.offDay);
    setDepartment(
      typeof shift.department === "object" && shift.department !== null
        ? (shift.department as any)._id || ""
        : (shift.department as any) || ""
    );
    setFormError("");
    setIsModalOpen(true);
  };

  const handleDeleteShift = async (id: string) => {
    await shiftService.delete(id);
    const res = await shiftService.getAll();
    if (res.data) setShifts(res.data);
  };

  const handleCreateShift = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError("");
    try {
      const payload = {
        shiftTitle: shiftTitle.trim(),
        startAt,
        endAt,
        department,
        offDay,
      } as any;
      if (editingShiftId) {
        await shiftService.update(editingShiftId, payload);
      } else {
        await shiftService.create(payload);
      }
      setShiftTitle("");
      setEditingShiftId(null);
      setIsModalOpen(false);
      const res = await shiftService.getAll();
      if (res.data) setShifts(res.data);
    } catch (err: any) {
      setFormError(
        err?.response?.data?.message || err?.message || "Failed to save shift."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {myShiftOnly ? "My Shift Schedule" : "Shift Management"}
          </h2>
          <p className="text-xs text-slate-500">
            {myShiftOnly ? "Your designated daily work hours and weekly rest day" : "Configure organizational work hours and designated off-days"}
          </p>
        </div>

        {!myShiftOnly && (
          <Can permission="createShift">
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs transition"
            >
              <FaPlus className="text-xs" />
              Create Shift
            </button>
          </Can>
        )}
      </div>

      {loadError && <p role="alert" className="text-xs text-red-700">{loadError}</p>}
      <DataTable columns={columns} data={shifts} isLoading={loading} emptyMessage="No shifts configured." />

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              {editingShiftId ? "Edit Shift" : "Create Shift"}
            </h3>
            {formError && (
              <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">{formError}</p>
            )}
            <form onSubmit={handleCreateShift} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Shift Title</label>
                <input
                  type="text"
                  required
                  value={shiftTitle}
                  onChange={(e) => setShiftTitle(e.target.value)}
                  placeholder="e.g. Morning Shift"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Start At</label>
                  <input
                    type="time"
                    required
                    value={startAt}
                    onChange={(e) => setStartAt(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">End At</label>
                  <input
                    type="time"
                    required
                    value={endAt}
                    onChange={(e) => setEndAt(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
                  <select
                    required
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  >
                    {departments.length === 0 ? (
                      <option value="">No departments found</option>
                    ) : (
                      departments.map((d) => (
                        <option key={d._id} value={d._id}>
                          {d.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Off Day</label>
                  <select
                    required
                    value={offDay}
                    onChange={(e) => setOffDay(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  >
                    {[
                      { value: 1, label: "Monday (1)" },
                      { value: 2, label: "Tuesday (2)" },
                      { value: 3, label: "Wednesday (3)" },
                      { value: 4, label: "Thursday (4)" },
                      { value: 5, label: "Friday (5)" },
                      { value: 6, label: "Saturday (6)" },
                      { value: 7, label: "Sunday (7)" },
                    ].map((day) => (
                      <option key={day.value} value={day.value}>
                        {day.label}
                      </option>
                    ))}
                  </select>
                </div>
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
                  {submitting ? "Creating..." : "Create Shift"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
