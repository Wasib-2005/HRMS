"use client";

import { useEffect, useState } from "react";
import { roleService } from "@/services/role.service";
import { RoleInterface } from "@/types/role.types";
import DataTable, { Column } from "@/components/common/DataTable";
import Badge from "@/components/common/Badge";
import Can from "@/components/guards/Can";
import { FaPlus, FaKey } from "react-icons/fa6";

export default function RoleTable() {
  const [roles, setRoles] = useState<RoleInterface[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const loadRoles = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await roleService.getAll();
      setRoles(res?.data || []);
    } catch (error) {
      setRoles([]);
      setLoadError(error instanceof Error ? error.message : "Unable to load roles.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoles();
  }, []);

  const columns: Column<RoleInterface>[] = [
    {
      header: "Role Name",
      accessorKey: "name",
      cell: (row) => (
        <div>
          <span className="font-semibold text-slate-900 flex items-center gap-2">
            <FaKey className="text-amber-500 text-xs" />
            {row.name}
          </span>
          {row.description && <p className="text-xs text-slate-500">{row.description}</p>}
        </div>
      ),
    },
    {
      header: "Active Permissions",
      cell: (row) => {
        const count = Object.values(row.permissions || {}).filter(Boolean).length;
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700">
            {count} / 39 permissions
          </span>
        );
      },
    },
    {
      header: "Status",
      accessorKey: "status",
      cell: (row) => <Badge status={row.status || "active"} />,
    },
    {
      header: "Created Date",
      cell: (row) => new Date(row.createdAt).toLocaleDateString(),
    },
    {
      header: "Actions",
      cell: (row) => (
        <div className="flex items-center gap-2">
          <Can permission="updateRole">
            <button
              type="button"
              onClick={() => openEditModal(row)}
              className="px-2.5 py-1 rounded-lg text-xs font-medium border border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              Edit
            </button>
          </Can>
          <Can permission="deleteRole">
            <button
              type="button"
              onClick={() => handleDeleteRole(row._id)}
              className="px-2.5 py-1 rounded-lg text-xs font-medium border border-red-200 text-red-600 hover:bg-red-50"
            >
              Delete
            </button>
          </Can>
        </div>
      ),
    },
  ];

  const [editingRole, setEditingRole] = useState<RoleInterface | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editStatus, setEditStatus] = useState<"active" | "inactive" | "disabled">("active");
  const [editPermissions, setEditPermissions] = useState<Record<string, boolean>>({});
  const [savingEdit, setSavingEdit] = useState(false);

  const openEditModal = (role: RoleInterface) => {
    setEditingRole(role);
    setEditName(role.name);
    setEditDescription(role.description || "");
    setEditStatus((role.status as "active" | "inactive" | "disabled") || "active");
    setEditPermissions({ ...(role.permissions || {}) });
  };

  const handleDeleteRole = async (id: string) => {
    await roleService.delete(id);
    const res = await roleService.getAll();
    if (res.data) setRoles(res.data);
  };

  const handleSavePermissions = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRole) return;
    setSavingEdit(true);
    try {
      await roleService.update(editingRole._id, {
        name: editName.trim(),
        description: editDescription.trim(),
        status: editStatus as any,
        permissions: editPermissions,
      });
      setEditingRole(null);
      const res = await roleService.getAll();
      if (res.data) setRoles(res.data);
    } finally {
      setSavingEdit(false);
    }
  };

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [roleName, setRoleName] = useState("");
  const [roleDescription, setRoleDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError("");
    try {
      await roleService.create({
        name: roleName.trim(),
        description: roleDescription.trim(),
        permissions: {},
      });
      setRoleName("");
      setRoleDescription("");
      setIsModalOpen(false);
      const res = await roleService.getAll();
      if (res.data) setRoles(res.data);
    } catch (err: any) {
      setFormError(
        err?.response?.data?.message || err?.message || "Failed to create role."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Roles & Permissions</h2>
          <p className="text-xs text-slate-500">Configure role-based access control and system rights</p>
        </div>

        <Can permission="createRole">
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs transition"
          >
            <FaPlus className="text-xs" />
            Create Role
          </button>
        </Can>
      </div>

      {loadError && <p role="alert" className="text-xs text-red-700">{loadError}</p>}
      <DataTable columns={columns} data={roles} isLoading={loading} emptyMessage="No roles found." />

      {editingRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4 max-h-[85vh] flex flex-col">
            <h3 className="text-base font-bold text-slate-900">
              Edit Permissions — {editingRole.name}
            </h3>
            <form onSubmit={handleSavePermissions} className="space-y-4 overflow-y-auto flex-1">
              <div className="space-y-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Role Name</label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
                  <input
                    type="text"
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) =>
                      setEditStatus(e.target.value as "active" | "inactive" | "disabled")
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="disabled">Disabled</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  "readEmployeeList", "readEmployee", "createEmployee", "updateEmployee", "deleteEmployee",
                  "readRoleList", "readRole", "createRole", "updateRole", "deleteRole",
                  "readDepartmentList", "readDepartment", "createDepartment", "updateDepartment", "deleteDepartment",
                  "readAssetList", "assignAsset", "createAsset", "readAsset", "updateAsset", "deleteAsset",
                  "readLeave", "createLeave", "updateLeave",
                  "readAttendance", "createAttendance", "updateAttendance",
                  "readShift", "createShift", "readHoliday", "createHoliday",
                  "readPayslip", "createPayroll",
                ].map((perm) => (
                  <label key={perm} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editPermissions[perm])}
                      onChange={(e) =>
                        setEditPermissions((prev) => ({ ...prev, [perm]: e.target.checked }))
                      }
                      className="rounded border-slate-300"
                    />
                    {perm}
                  </label>
                ))}
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingRole(null)}
                  className="px-3 py-2 rounded-lg text-xs font-medium border border-slate-300 text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-50"
                >
                  {savingEdit ? "Saving..." : "Save Permissions"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">Create Role</h3>
            {formError && (
              <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">{formError}</p>
            )}
            <form onSubmit={handleCreateRole} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Role Name</label>
                <input
                  type="text"
                  required
                  value={roleName}
                  onChange={(e) => setRoleName(e.target.value)}
                  placeholder="e.g. HR Manager"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={roleDescription}
                  onChange={(e) => setRoleDescription(e.target.value)}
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
                  {submitting ? "Creating..." : "Create Role"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
