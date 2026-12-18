"use client";

import { useEffect, useState } from "react";
import { departmentService } from "@/services/department.service";
import employeeService from "@/services/employee.service";
import apiClient from "@/services/api.client";
import { ApiResponse } from "@/types/api.types";
import { DepartmentInterface } from "@/types/department.types";
import DataTable, { Column } from "@/components/common/DataTable";
import Badge from "@/components/common/Badge";
import Can from "@/components/guards/Can";
import { FaPlus } from "react-icons/fa6";

export default function DepartmentTable() {
  const [departments, setDepartments] = useState<DepartmentInterface[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const loadData = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await departmentService.getAll();
      setDepartments(res?.data || []);
    } catch (error) {
      setDepartments([]);
      setLoadError(error instanceof Error ? error.message : "Unable to load departments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const columns: Column<DepartmentInterface>[] = [
    {
      header: "Code",
      accessorKey: "dept_id",
      cell: (row) => <span className="font-mono font-bold text-sky-600">{row.dept_id}</span>,
    },
    {
      header: "Department Name",
      accessorKey: "name",
      cell: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.name}</p>
          {row.description && <p className="text-xs text-slate-500">{row.description}</p>}
        </div>
      ),
    },
    {
      header: "Status",
      accessorKey: "status",
      cell: (row) => <Badge status={row.status} />,
    },
    {
      header: "Created Date",
      cell: (row) => new Date(row.createdAt).toLocaleDateString(),
    },
    {
      header: "Actions",
      cell: (row) => (
        <div className="flex items-center gap-2">
          <Can permission="updateDepartment">
            <button
              type="button"
              onClick={() => openEditDepartment(row)}
              className="px-2.5 py-1 rounded-lg text-xs font-medium border border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              Edit
            </button>
          </Can>
          <Can permission="deleteDepartment">
            <button
              type="button"
              onClick={() => handleDeleteDepartment(row._id)}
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
  const [editingDeptId, setEditingDeptId] = useState<string | null>(null);
  const [deptId, setDeptId] = useState("");
  const [deptName, setDeptName] = useState("");
  const [deptDesc, setDeptDesc] = useState("");
  const [deptStatus, setDeptStatus] = useState<"active" | "inactive" | "disabled">("active");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const openEditDepartment = (dept: DepartmentInterface) => {
    setEditingDeptId(dept._id);
    setDeptId(dept.dept_id || "");
    setDeptName(dept.name);
    setDeptDesc(dept.description || "");
    setDeptStatus((dept.status as "active" | "inactive" | "disabled") || "active");
    setFormError("");
    setIsModalOpen(true);
  };

  const handleDeleteDepartment = async (id: string) => {
    await departmentService.delete(id);
    const res = await departmentService.getAll();
    if (res.data) setDepartments(res.data);
  };

  const handleCreateDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError("");
    try {
      const payload: any = {
        name: deptName.trim(),
        description: deptDesc.trim(),
        status: deptStatus,
      };
      if (deptId.trim()) {
        payload.dept_id = deptId.trim().toUpperCase();
      }
      if (editingDeptId) {
        await departmentService.update(editingDeptId, payload);
      } else {
        await departmentService.create(payload);
      }
      setDeptId("");
      setDeptName("");
      setDeptDesc("");
      setDeptStatus("active");
      setEditingDeptId(null);
      setIsModalOpen(false);
      const res = await departmentService.getAll();
      if (res.data) setDepartments(res.data);
    } catch (err: any) {
      setFormError(
        err?.response?.data?.message || err?.message || "Failed to save department."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Departments</h2>
          <p className="text-xs text-slate-500">Manage company organizational units & divisions</p>
        </div>

        <Can permission="createDepartment">
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs transition"
          >
            <FaPlus className="text-xs" />
            Add Department
          </button>
        </Can>
      </div>

      {loadError && <p role="alert" className="text-xs text-red-700">{loadError}</p>}
      <DataTable columns={columns} data={departments} isLoading={loading} emptyMessage="No departments found." />

      <DepartmentAssignmentsSection departments={departments} />

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              {editingDeptId ? "Edit Department" : "Add Department"}
            </h3>
            {formError && (
              <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">{formError}</p>
            )}
            <form onSubmit={handleCreateDepartment} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Dept ID</label>
                  <input
                    type="text"
                    value={deptId}
                    onChange={(e) => setDeptId(e.target.value)}
                    placeholder="e.g. ENG-01"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                  <select
                    value={deptStatus}
                    onChange={(e) =>
                      setDeptStatus(e.target.value as "active" | "inactive" | "disabled")
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="disabled">Disabled</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Department Name</label>
                <input
                  type="text"
                  required
                  value={deptName}
                  onChange={(e) => setDeptName(e.target.value)}
                  placeholder="e.g. Engineering"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={deptDesc}
                  onChange={(e) => setDeptDesc(e.target.value)}
                  placeholder="Optional description"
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
                  {submitting ? "Adding..." : "Add Department"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function DepartmentAssignmentsSection({
  departments,
}: {
  departments: DepartmentInterface[];
}) {
  const [assignments, setAssignments] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [editingAssignId, setEditingAssignId] = useState<string | null>(null);
  const [selectedDept, setSelectedDept] = useState("");
  const [selectedUser, setSelectedUser] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const loadAssignments = async () => {
    setLoading(true);
    try {
      const [assignRes, empRes] = await Promise.all([
        apiClient.get<ApiResponse<any[]>>("/department-assign").catch(() => ({ data: [] })),
        employeeService.getAll(),
      ]);
      setAssignments(assignRes.data || []);
      const empList = (empRes.data || []) as any[];
      setEmployees(empList);
      if (empList.length > 0 && !selectedUser) {
        setSelectedUser(empList[0]._id);
      }
      if (departments.length > 0 && !selectedDept) {
        setSelectedDept(departments[0]._id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssignments();
  }, [departments.length]);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const payload = {
        dept_id: selectedDept,
        departmentId: selectedDept,
        userId: selectedUser,
      };
      if (editingAssignId) {
        await apiClient.put(`/department-assign/${editingAssignId}`, payload);
      } else {
        await apiClient.post("/department-assign", payload);
      }
      setEditingAssignId(null);
      setIsAssignOpen(false);
      await loadAssignments();
    } catch (err: any) {
      setError(
        err?.response?.data?.message || err?.message || "Failed to assign department."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const assignColumns: Column<any>[] = [
    {
      header: "Employee",
      cell: (row) => {
        const u = row.userId || row.user || {};
        return <span className="font-medium text-slate-900">{u.name || u.email || "Employee"}</span>;
      },
    },
    {
      header: "Department",
      cell: (row) => {
        const d = row.departmentId || row.department || {};
        return <span className="text-slate-700">{d.name || "Department"}</span>;
      },
    },
    {
      header: "Status",
      cell: (row) => <Badge status={row.status || "active"} />,
    },
    {
      header: "Actions",
      cell: (row) => (
        <div className="flex items-center gap-2">
          <Can permission="updateDepartment">
            <button
              type="button"
              onClick={() => {
                setEditingAssignId(row._id);
                const d = row.departmentId || row.department || {};
                const u = row.userId || row.user || {};
                setSelectedDept(d._id || row.dept_id || "");
                setSelectedUser(u._id || row.userId || "");
                setError("");
                setIsAssignOpen(true);
              }}
              className="px-2.5 py-1 rounded-lg text-xs font-medium border border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              Edit
            </button>
          </Can>
          <Can permission="updateDepartment">
            <button
              type="button"
              onClick={async () => {
                await apiClient.delete(`/department-assign/${row._id}`);
                await loadAssignments();
              }}
              className="px-2.5 py-1 rounded-lg text-xs font-medium border border-red-200 text-red-600 hover:bg-red-50"
            >
              Remove
            </button>
          </Can>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4 pt-6 border-t border-slate-200">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Department Assignments</h3>
          <p className="text-xs text-slate-500">Assign employees to departments</p>
        </div>

        <Can permission="updateDepartment">
          <button
            type="button"
            onClick={() => {
              setEditingAssignId(null);
              setError("");
              if (departments.length > 0 && !selectedDept) setSelectedDept(departments[0]._id);
              setIsAssignOpen(true);
            }}
            className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs transition"
          >
            <FaPlus className="text-xs" />
            Assign Department
          </button>
        </Can>
      </div>

      <DataTable
        columns={assignColumns}
        data={assignments}
        isLoading={loading}
        emptyMessage="No department assignments found."
      />

      {isAssignOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              {editingAssignId ? "Edit Department Assignment" : "Assign Department to User"}
            </h3>
            {error && (
              <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>
            )}
            <form onSubmit={handleAssign} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Employee</label>
                <select
                  required
                  value={selectedUser}
                  onChange={(e) => setSelectedUser(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                >
                  {employees.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.name || emp.email || emp._id}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
                <select
                  required
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                >
                  {departments.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAssignOpen(false)}
                  className="px-3 py-2 rounded-lg text-xs font-medium border border-slate-300 text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {submitting ? "Assigning..." : "Assign Department"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
