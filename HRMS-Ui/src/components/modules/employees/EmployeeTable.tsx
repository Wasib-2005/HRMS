"use client";

import { useCallback, useEffect, useState } from "react";
import { employeeService } from "@/services/employee.service";
import apiClient from "@/services/api.client";
import reviewQueueService from "@/services/reviewQueue.service";
import { departmentService } from "@/services/department.service";
import { shiftService } from "@/services/shift.service";
import { roleService } from "@/services/role.service";
import {
  EmployeeActivityData,
  EmployeeRecord,
  CreateEmployeeInput,
} from "@/types/employee.types";
import { DepartmentInterface } from "@/types/department.types";
import { ShiftInterface } from "@/types/shift.types";
import { RoleInterface } from "@/types/role.types";
import DataTable, { Column } from "@/components/ui/DataTable";
import Badge from "@/components/ui/Badge";
import Modal from "@/components/ui/Modal";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Can from "@/components/guards/Can";
import { usePermissions } from "@/hooks/usePermissions";
import {
  LuUserPlus,
  LuSearch,
  LuFilter,
  LuBuilding2,
  LuClock,
  LuShieldCheck,
  LuPenLine,
  LuTrash2,
  LuUser,
  LuCheck,
  LuRefreshCw,
  LuEye,
  LuEyeOff,
  LuCopy,
  LuSparkles,
} from "react-icons/lu";
import { useLanguage } from "@/context/LanguageContext";
import { useInfiniteData } from "@/hooks/useInfiniteData";
import { PASSWORD_PATTERN, passwordMeetsPolicy } from "@/lib/passwordPolicy";

export default function EmployeeTable() {
  const { t, language } = useLanguage();
  const { hasPermission } = usePermissions();
  const canEditEmployee = hasPermission("updateEmployee");
  const locale = language === "bn" ? "bn-BD" : undefined;
  const [departments, setDepartments] = useState<DepartmentInterface[]>([]);
  const [shifts, setShifts] = useState<ShiftInterface[]>([]);
  const [roles, setRoles] = useState<RoleInterface[]>([]);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRole, setSelectedRole] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedDept, setSelectedDept] = useState("all");
  const [selectedShift, setSelectedShift] = useState("all");
  const [appliedSearchQuery, setAppliedSearchQuery] = useState("");
  const [draftRole, setDraftRole] = useState("all");
  const [draftStatus, setDraftStatus] = useState("all");
  const [draftDept, setDraftDept] = useState("all");
  const [draftShift, setDraftShift] = useState("all");
  const fetchEmployeePage = useCallback(async (page: number, limit: number) => {
    const response = await employeeService.getAll({
      page,
      limit,
      search: appliedSearchQuery || undefined,
      role: selectedRole !== "all" ? selectedRole : undefined,
      status: selectedStatus !== "all" ? selectedStatus : undefined,
      dept_id: selectedDept !== "all" ? selectedDept : undefined,
      shiftId: selectedShift !== "all" ? selectedShift : undefined,
    });
    return response.data || [];
  }, [appliedSearchQuery, selectedDept, selectedRole, selectedShift, selectedStatus]);
  const {
    data: employees,
    loading,
    loadingMore,
    hasMore,
    error: loadError,
    reload: loadEmployees,
    loadMore,
  } = useInfiniteData(fetchEmployeePage);

  // Modals
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeRecord | null>(null);
  const [activityEmployee, setActivityEmployee] = useState<EmployeeRecord | null>(null);
  const [activityData, setActivityData] = useState<EmployeeActivityData | null>(null);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState("");
  const [highlightedLeaveId, setHighlightedLeaveId] = useState<string | null>(null);
  const [activityActionMessage, setActivityActionMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [cancellingLeaveId, setCancellingLeaveId] = useState<string | null>(null);

  const loadActivityData = async (emp: EmployeeRecord) => {
    setActivityError("");
    setActivityLoading(true);
    try {
      const res = await apiClient.get<{ success: boolean; data: EmployeeActivityData }>(
        `/employees/${emp._id}/activity`,
      );
      setActivityData(res.data);
    } catch (error) {
      setActivityError(
        error instanceof Error ? error.message : "Failed to load employee activity.",
      );
    } finally {
      setActivityLoading(false);
    }
  };

  const openActivityModal = async (emp: EmployeeRecord) => {
    setActivityEmployee(emp);
    setActivityData(null);
    setActivityActionMessage(null);
    await loadActivityData(emp);
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const employeeId = params.get("employeeId");
    if (!employeeId) return;

    const leaveId = params.get("leaveId");
    if (leaveId) setHighlightedLeaveId(leaveId);

    let active = true;
    employeeService
      .getById(employeeId)
      .then((response) => {
        if (active && response.data) void openActivityModal(response.data);
      })
      .catch((error: unknown) => {
        if (active) {
          setActivityError(error instanceof Error ? error.message : "Unable to load employee profile.");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleCancelApprovedLeave = async (
    leave: EmployeeActivityData["leaves"][number],
  ) => {
    const employee = activityEmployee;
    if (!employee) return;

    if (leave.startDate <= new Date().toISOString().slice(0, 10)) {
      setActivityActionMessage({
        type: "error",
        text: "Approved leave can only be cancelled before its start date.",
      });
      await loadActivityData(employee);
      return;
    }

    if (
      !window.confirm(
        `Cancel the approved leave for ${employee.name} from ${leave.startDate} to ${leave.endDate}?`,
      )
    ) return;

    setCancellingLeaveId(leave._id);
    setActivityActionMessage(null);
    try {
      await reviewQueueService.process("leave", leave._id, "cancelled");
      setActivityActionMessage({
        type: "success",
        text: "Approved leave cancelled and balance restored.",
      });
      await loadActivityData(employee);
    } catch (error) {
      setActivityActionMessage({
        type: "error",
        text: error instanceof Error ? error.message : "Failed to cancel approved leave.",
      });
    } finally {
      setCancellingLeaveId(null);
    }
  };

  // Password visibility & credential success popup
  const [showPassword, setShowPassword] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<{
    name: string;
    email: string;
    password: string;
    role: string;
    departmentName: string;
  } | null>(null);
  const [copiedCredentials, setCopiedCredentials] = useState(false);

  // Form state
  const [formData, setFormData] = useState<CreateEmployeeInput>({
    name: "",
    email: "",
    password: "",
    role: "Employee",
    dept_id: "",
    shiftId: "",
    status: "active",
  });
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [toastMessage, setToastMessage] = useState("");

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 4000);
  };

  const loadDependencies = async () => {
    try {
      const [deptRes, shiftRes, roleRes] = await Promise.all([
        departmentService.getAll(),
        shiftService.getAll(),
        roleService.getAll(),
      ]);
      setDepartments(deptRes?.data || []);
      setShifts(shiftRes?.data || []);
      setRoles(roleRes?.data || []);
    } catch (err) {
      console.error("Failed to load metadata dependencies:", err);
    }
  };

  useEffect(() => {
    loadDependencies();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlSearch = params.get("search");
    if (!urlSearch) return;
    setSearchQuery(urlSearch);
    setAppliedSearchQuery(urlSearch);
    params.delete("search");
    const remaining = params.toString();
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${remaining ? `?${remaining}` : ""}`,
    );
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedSearchQuery(searchQuery);
  };

  const activeFilterCount = [
    selectedRole,
    selectedStatus,
    selectedDept,
    selectedShift,
  ].filter((value) => value !== "all").length;

  const openFilterModal = () => {
    setDraftRole(selectedRole);
    setDraftStatus(selectedStatus);
    setDraftDept(selectedDept);
    setDraftShift(selectedShift);
    setIsFilterModalOpen(true);
  };

  const handleApplyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    setSelectedRole(draftRole);
    setSelectedStatus(draftStatus);
    setSelectedDept(draftDept);
    setSelectedShift(draftShift);
    setIsFilterModalOpen(false);
  };

  const clearFilterDraft = () => {
    setDraftRole("all");
    setDraftStatus("all");
    setDraftDept("all");
    setDraftShift("all");
  };

  const generateRandomPassword = () => {
    const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const lower = "abcdefghjkmnpqrstuvwxyz";
    const numbers = "23456789";
    const symbols = "!@#$%&*";
    const randomIndex = (length: number) => {
      const value = new Uint32Array(1);
      crypto.getRandomValues(value);
      return value[0] % length;
    };
    let pass = "";
    pass += upper[randomIndex(upper.length)];
    pass += lower[randomIndex(lower.length)];
    pass += numbers[randomIndex(numbers.length)];
    pass += symbols[randomIndex(symbols.length)];
    const allChars = upper + lower + numbers + symbols;
    for (let i = 0; i < 12; i++) {
      pass += allChars[randomIndex(allChars.length)];
    }
    const characters = pass.split("");
    for (let index = characters.length - 1; index > 0; index--) {
      const swapIndex = randomIndex(index + 1);
      [characters[index], characters[swapIndex]] = [characters[swapIndex], characters[index]];
    }
    pass = characters.join("");
    setFormData((prev) => ({ ...prev, password: pass }));
    setShowPassword(true);
  };

  const openAddModal = () => {
    setFormData({
      name: "",
      email: "",
      password: "",
      role: "Employee",
      dept_id: departments[0]?.dept_id || "",
      shiftId: shifts[0]?._id || "",
      status: "active",
    });
    setShowPassword(true);
    setFormError("");
    setIsAddModalOpen(true);
  };

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!formData.name.trim() || !formData.email.trim() || !formData.password.trim()) {
      setFormError("Name, email, and password are required.");
      return;
    }
    if (!passwordMeetsPolicy(formData.password)) {
      setFormError("Password must be 12-128 characters and include uppercase, lowercase, number, and symbol characters.");
      return;
    }

    setFormSubmitting(true);
    try {
      await employeeService.create(formData);
      const deptName =
        departments.find((d) => d.dept_id === formData.dept_id)?.name ||
        formData.dept_id ||
        "General";

      setIsAddModalOpen(false);
      setCreatedCredentials({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        role: formData.role || "Employee",
        departmentName: deptName,
      });

      showToast("Employee created and enrolled successfully!");
      loadEmployees();
    } catch (err: any) {
      setFormError(err.message || "Failed to create employee.");
    } finally {
      setFormSubmitting(false);
    }
  };

  const openEditModal = (emp: EmployeeRecord) => {
    setSelectedEmployee(emp);
    setFormData({
      name: emp.name,
      email: emp.email,
      password: "",
      role: emp.role || "Employee",
      dept_id: emp.department?.dept_id || "",
      shiftId: emp.shift?._id || "",
      status: (emp.status as any) || "active",
    });
    setFormError("");
    setIsEditModalOpen(true);
  };

  const handleUpdateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployee || !canEditEmployee) return;

    setFormSubmitting(true);
    try {
      await employeeService.update(selectedEmployee._id, {
        name: formData.name,
        role: formData.role,
        status: formData.status,
        dept_id: formData.dept_id || undefined,
        shiftId: formData.shiftId || undefined,
      });
      setIsEditModalOpen(false);
      showToast("Employee profile updated successfully!");
      loadEmployees();
    } catch (err: any) {
      setFormError(err.message || "Failed to update employee.");
    } finally {
      setFormSubmitting(false);
    }
  };

  const openDeleteDialog = (emp: EmployeeRecord) => {
    setSelectedEmployee(emp);
    setIsConfirmDeleteOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!selectedEmployee) return;
    try {
      await employeeService.delete(selectedEmployee._id);
      setIsConfirmDeleteOpen(false);
      showToast("Employee account deactivated.");
      loadEmployees();
    } catch (err: any) {
      alert(err.message || "Failed to deactivate employee.");
    }
  };

  const columns: Column<EmployeeRecord>[] = [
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
        const role = row.role || "Employee";
        let color = "bg-slate-50 text-slate-700 border-slate-200";
        if (role === "Admin") color = "bg-purple-50 text-purple-700 border-purple-200";
        if (role === "HR") color = "bg-indigo-50 text-indigo-700 border-indigo-200";
        if (role === "Employee") color = "bg-sky-50 text-sky-700 border-sky-200";

        return (
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${color}`}>
            <LuShieldCheck className="text-[11px]" />
            {role}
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

  return (
    <div className="space-y-5">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-2.5 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl text-xs font-semibold animate-fade-in border border-slate-700">
          <LuCheck className="text-emerald-400 text-base" />
          <span>{t(toastMessage)}</span>
        </div>
      )}

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            {t("Employee Directory")}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {t("Manage company users, system roles, department transfers, and work schedules.")}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => void loadEmployees()}
            className="p-2.5 text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition shadow-2xs"
            title={t("Refresh Table")}
          >
            <LuRefreshCw className={`text-sm ${loading ? "animate-spin" : ""}`} />
          </button>

          <Can permission="createEmployee">
            <button
              onClick={openAddModal}
              className="flex items-center gap-2 bg-[#0084f4] hover:bg-sky-600 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl shadow-xs transition"
            >
              <LuUserPlus className="text-base" />
              <span>{t("Add Employee")}</span>
            </button>
          </Can>
        </div>
      </div>

      {/* Filter Strip */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <form onSubmit={handleSearchSubmit} className="relative flex-1">
          <LuSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label={t("Search by name or email address...")}
            placeholder={t("Search by name or email address...")}
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-[#0084f4] focus:ring-1 focus:ring-[#0084f4]"
          />
        </form>

        <button
          type="button"
          onClick={openFilterModal}
          aria-label={t("Filter employees")}
          aria-haspopup="dialog"
          aria-expanded={isFilterModalOpen}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:border-sky-300 hover:bg-sky-50 focus:outline-none focus:ring-2 focus:ring-sky-500"
        >
          <LuFilter aria-hidden="true" className="text-sm" />
          <span>{t("Filters")}</span>
          {activeFilterCount > 0 && (
            <span className="inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-sky-100 px-1 text-[10px] font-semibold text-sky-700">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      <Modal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        title={t("Filter employees")}
        maxWidth="md"
      >
        <form onSubmit={handleApplyFilters} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block text-xs font-medium text-slate-700">
              <span className="mb-1.5 block">{t("Status")}</span>
              <select
                value={draftStatus}
                onChange={(e) => setDraftStatus(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:outline-none focus:border-[#0084f4]"
              >
                <option value="all">{t("All Status")}</option>
                <option value="active">{t("Active")}</option>
                <option value="disabled">{t("Disabled")}</option>
              </select>
            </label>

            <label className="block text-xs font-medium text-slate-700">
              <span className="mb-1.5 block">{t("Department")}</span>
              <select
                value={draftDept}
                onChange={(e) => setDraftDept(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:outline-none focus:border-[#0084f4]"
              >
                <option value="all">{t("All Departments")}</option>
                {departments.map((department) => (
                  <option
                    key={department.dept_id || department._id}
                    value={department.dept_id}
                  >
                    {department.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-medium text-slate-700">
              <span className="mb-1.5 block">{t("Shift Schedule")}</span>
              <select
                value={draftShift}
                onChange={(e) => setDraftShift(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:outline-none focus:border-[#0084f4]"
              >
                <option value="all">{t("All Shifts")}</option>
                <option value="unassigned">{t("No Shift")}</option>
                {shifts.map((shift) => (
                  <option key={shift._id} value={shift._id}>
                    {shift.shiftTitle}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-medium text-slate-700">
              <span className="mb-1.5 block">{t("Role")}</span>
              <select
                value={draftRole}
                onChange={(e) => setDraftRole(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:outline-none focus:border-[#0084f4]"
              >
                <option value="all">{t("All Roles")}</option>
                <option value="Admin">Admin</option>
                <option value="HR">HR</option>
                <option value="Employee">Employee</option>
                {roles
                  .filter(
                    (role) =>
                      role.status === "active" &&
                      !["Admin", "HR", "Employee"].includes(role.name),
                  )
                  .map((role) => (
                    <option key={role._id} value={role.name}>
                      {role.name}
                    </option>
                  ))}
              </select>
            </label>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={clearFilterDraft}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              {t("Clear filters")}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#0084f4] px-4 py-2.5 text-xs font-semibold text-white hover:bg-sky-600"
            >
              {t("Apply filters")}
            </button>
          </div>
        </form>
      </Modal>

      {/* Main Table */}
      {loadError && <p role="alert" className="text-xs text-red-700">{t(loadError)}</p>}
      <DataTable
        columns={columns}
        data={employees}
        isLoading={loading}
        emptyMessage={t("No employees found matching the selected criteria.")}
        hasMore={hasMore}
        isLoadingMore={loadingMore}
        loadMoreError={loadError}
        onLoadMore={loadMore}
        onRetryLoadMore={loadMore}
      />

      {/* Quick Add Employee Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title={t("Quick Onboarding: Add New Employee")}
        maxWidth="lg"
      >
        <form onSubmit={handleCreateEmployee} className="space-y-4">
          {formError && (
            <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {t(formError)}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t("Full Name")} *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder={t("e.g. Alex Mercer")}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#0084f4]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t("Work Email")} *
              </label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder={t("name@company.com")}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#0084f4]"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700">
                {t("Temporary Password")} * ({t("12-128 characters with mixed character types")})
              </label>
              <button
                type="button"
                onClick={generateRandomPassword}
                className="text-[11px] font-semibold text-[#0084f4] hover:text-sky-700 flex items-center gap-1 transition"
                title={t("Generate secure random password")}
              >
                <LuSparkles className="text-xs" />
                <span>{t("Auto-Generate")}</span>
              </button>
            </div>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={12}
                maxLength={128}
                pattern={PASSWORD_PATTERN}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="••••••••"
                className="w-full text-xs pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#0084f4] font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition"
                title=                {showPassword ? t("Hide password") : t("Show password")}
              >
                {showPassword ? <LuEyeOff className="text-sm" /> : <LuEye className="text-sm" />}
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {t("You will be able to review and copy these credentials immediately after saving.")}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t("System Role")}
              </label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#0084f4]"
              >
                <option value="Employee">{t("Employee")} ({t("Standard Portal")})</option>
                <option value="HR">HR ({t("Operational Admin")})</option>
                <option value="Admin">Admin ({t("Super Admin")})</option>
                {roles
                  .filter(
                    (r) =>
                      (r.status === "active" || r.name === formData.role) &&
                      !["Admin", "HR", "Employee"].includes(r.name),
                  )
                  .map((r) => (
                    <option key={r._id} value={r.name}>
                      {r.name}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t("Initial Department")}
              </label>
              <select
                value={formData.dept_id}
                onChange={(e) => setFormData({ ...formData, dept_id: e.target.value })}
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#0084f4]"
              >
                <option value="">{t("Select Department...")}</option>
                {departments.map((d) => (
                  <option key={d.dept_id || d._id} value={d.dept_id}>
                    {d.name} ({d.dept_id})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t("Assigned Shift Schedule")}
              </label>
              <select
                value={formData.shiftId}
                onChange={(e) => setFormData({ ...formData, shiftId: e.target.value })}
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#0084f4]"
              >
                <option value="">{t("Select Shift Schedule...")}</option>
                {shifts.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.shiftTitle} ({s.startAt} - {s.endAt})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t("Account Status")}
              </label>
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value as any })
                }
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#0084f4]"
              >
                <option value="active">{t("Active")} ({t("Can log in")})</option>
                <option value="disabled">{t("Disabled")} ({t("Suspended")})</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
            >
              {t("Cancel")}
            </button>
            <button
              type="submit"
              disabled={formSubmitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#0084f4] hover:bg-sky-600 rounded-xl shadow-xs transition disabled:opacity-50"
            >
              {formSubmitting ? t("Creating...") : t("Save Employee")}
            </button>
          </div>
        </form>
      </Modal>

      {/* Credentials Created Card Modal */}
      <Modal
        isOpen={!!createdCredentials}
        onClose={() => setCreatedCredentials(null)}
        title={t("Employee Credentials Created")}
        maxWidth="md"
      >
        {createdCredentials && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
              <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-sm shrink-0">
                <LuCheck />
              </div>
              <div>
                <p className="font-bold">{t("Account Enrolled Successfully")}</p>
                <p className="text-[11px] text-emerald-700 mt-0.5">
                  {t("Share these temporary credentials with the employee so they can log into their portal.")}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
              <div>
                <span className="text-slate-400 font-medium">{t("Portal URL:")}</span>
                <p className="font-mono text-slate-700 font-semibold select-all">
                  http://localhost:3000/login
                </p>
              </div>

              <div>
                <span className="text-slate-400 font-medium">{t("Full Name:")}</span>
                <p className="font-semibold text-slate-900">{createdCredentials.name}</p>
              </div>

              <div>
                <span className="text-slate-400 font-medium">{t("Login Email:")}</span>
                <p className="font-mono text-slate-900 font-semibold select-all">
                  {createdCredentials.email}
                </p>
              </div>

              <div>
                <span className="text-slate-400 font-medium">{t("Temporary Password:")}</span>
                <div className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-slate-200 mt-0.5">
                  <span className="font-mono text-[#0084f4] font-bold tracking-wide select-all text-sm">
                    {createdCredentials.password}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(createdCredentials.password);
                      showToast("Password copied to clipboard!");
                    }}
                    className="p-1 text-slate-400 hover:text-slate-600 transition"
                    aria-label={t("Copy password only")}
                  >
                    <LuCopy className="text-sm" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500">
                <span>{t("Role")}: <strong className="text-slate-700">{createdCredentials.role}</strong></span>
                <span>{t("Department")}: <strong className="text-slate-700">{createdCredentials.departmentName}</strong></span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  const text = `Welcome to EuITSols HRMS!\n\nPortal: http://localhost:3000/login\nEmail: ${createdCredentials.email}\nTemporary Password: ${createdCredentials.password}\nRole: ${createdCredentials.role}\nDepartment: ${createdCredentials.departmentName}\n\nPlease change your password after your first login under Profile Settings.`;
                  navigator.clipboard.writeText(text);
                  setCopiedCredentials(true);
                  setTimeout(() => setCopiedCredentials(false), 3000);
                  showToast("Full credentials copied to clipboard!");
                }}
                className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0084f4] hover:bg-sky-600 rounded-xl shadow-xs transition"
              >
                {copiedCredentials ? <LuCheck className="text-xs" /> : <LuCopy className="text-xs" />}
                <span>{copiedCredentials ? t("Copied All!") : t("Copy All Credentials")}</span>
              </button>

              <button
                type="button"
                onClick={() => setCreatedCredentials(null)}
                className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
              >
                {t("Done")}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit Employee Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title={t("Edit Employee Information")}
        maxWidth="lg"
      >
        <div className="space-y-6">
        {canEditEmployee && (
        <form onSubmit={handleUpdateEmployee} className="space-y-4">
          {formError && (
            <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {t(formError)}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t("Full Name")}
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#0084f4]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t("System Role")}
              </label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#0084f4]"
              >
                <option value="Employee">{t("Employee")}</option>
                <option value="HR">HR</option>
                <option value="Admin">Admin</option>
                {roles
                  .filter((r) => !["Admin", "HR", "Employee"].includes(r.name))
                  .map((r) => (
                    <option key={r._id} value={r.name}>
                      {r.name}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t("Department (Transfer)")}
              </label>
              <select
                value={formData.dept_id}
                onChange={(e) => setFormData({ ...formData, dept_id: e.target.value })}
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#0084f4]"
              >
                <option value="">{t("No Department")}</option>
                {departments.map((d) => (
                  <option key={d.dept_id || d._id} value={d.dept_id}>
                    {d.name} ({d.dept_id})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t("Shift Schedule")}
              </label>
              <select
                value={formData.shiftId}
                onChange={(e) => setFormData({ ...formData, shiftId: e.target.value })}
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#0084f4]"
              >
                <option value="">{t("No Shift")}</option>
                {shifts.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.shiftTitle} ({s.startAt} - {s.endAt})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t("Account Status")}
              </label>
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value as any })
                }
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#0084f4]"
              >
                <option value="active">{t("Active")}</option>
                <option value="disabled">{t("Disabled")}</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
            >
              {t("Cancel")}
            </button>
            <button
              type="submit"
              disabled={formSubmitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#0084f4] hover:bg-sky-600 rounded-xl shadow-xs transition disabled:opacity-50"
            >
              {formSubmitting ? t("Updating...") : t("Update Employee")}
            </button>
          </div>
        </form>
        )}

        </div>
      </Modal>

      {/* Deactivate Confirm Dialog */}
      <ConfirmDialog
        isOpen={isConfirmDeleteOpen}
        onClose={() => setIsConfirmDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        title={t("Deactivate Employee Account")}
        message={`${t("Are you sure you want to deactivate")} ${selectedEmployee?.name || t("this employee")}? ${t("Their active sessions and department assignments will be disabled.")}`}
        confirmText={t("Deactivate")}
        variant="danger"
      />
      {activityEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-5xl rounded-2xl bg-white p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {t("Employee Profile & Activity")} —{" "}
                {activityData?.employee.name || activityEmployee.name || activityEmployee.email}
              </h3>
              <button
                type="button"
                onClick={() => setActivityEmployee(null)}
                className="px-3 py-1 rounded-lg text-xs font-medium border border-slate-300 text-slate-700"
              >
                {t("Close")}
              </button>
            </div>

            {activityActionMessage && (
              <p
                role={activityActionMessage.type === "error" ? "alert" : "status"}
                className={`rounded-lg p-3 text-sm ${
                  activityActionMessage.type === "success"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-rose-50 text-rose-700"
                }`}
              >
                {t(activityActionMessage.text)}
              </p>
            )}

            {activityLoading ? (
              <p className="text-sm text-slate-500">{t("Loading employee profile and activity...")}</p>
            ) : activityError ? (
              <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
                {t(activityError)}
              </p>
            ) : activityData ? (
              <div className="space-y-5 text-xs">
                <section className="rounded-xl border border-slate-200 p-4">
                  <h4 className="mb-3 font-semibold text-slate-900">{t("Employee Profile")}</h4>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      { label: "Name", value: activityData.employee.name },
                      { label: "Email", value: activityData.employee.email },
                      { label: "Employee ID", value: activityData.employee._id },
                      { label: "Role", value: activityData.employee.role },
                      {
                        label: "Status",
                        value: activityData.employee.status,
                      },
                      {
                        label: "Department",
                        value:
                          activityData.employee.department?.name ||
                          activityData.employee.department?.dept_id ||
                          "Not assigned",
                      },
                      {
                        label: "Shift",
                        value: activityData.employee.shift?.shiftTitle || "Not assigned",
                      },
                      {
                        label: "Shift Hours",
                        value: activityData.employee.shift
                          ? `${activityData.employee.shift.startAt || "—"} - ${activityData.employee.shift.endAt || "—"}`
                          : "—",
                      },
                      {
                        label: "Joined",
                        value: activityData.employee.createdAt
                          ? new Date(activityData.employee.createdAt).toLocaleDateString()
                          : "—",
                      },
                      {
                        label: "Last Updated",
                        value: activityData.employee.updatedAt
                          ? new Date(activityData.employee.updatedAt).toLocaleDateString()
                          : "—",
                      },
                    ].map((field) => (
                      <div key={field.label} className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase text-slate-400">
                          {t(field.label)}
                        </p>
                        <p className="mt-1 break-words font-medium text-slate-800">
                          {field.value || "—"}
                        </p>
                      </div>
                    ))}
                  </div>
                  {!!activityData.employee.departmentHistory?.length && (
                    <div className="mt-4 border-t border-slate-100 pt-3">
                      <h5 className="mb-2 text-[10px] font-semibold uppercase text-slate-400">
                        {t("Department History")}
                      </h5>
                      <div className="flex flex-wrap gap-2">
                        {activityData.employee.departmentHistory.map((assignment, index) => {
                          const department =
                            typeof assignment.department === "string"
                              ? assignment.department
                              : assignment.department?.name || assignment.dept_id || "Department";
                          return (
                            <span
                              key={assignment._id || `${assignment.dept_id}-${index}`}
                              className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] text-slate-600"
                            >
                              {department} · {assignment.status || "assigned"}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </section>

                <section>
                  <h4 className="mb-3 font-semibold text-slate-900">{t("All-time Statistics")}</h4>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                    {[
                      {
                        label: "Attendance Days",
                        value: activityData.stats.attendance.totalDays,
                        detail: `${activityData.stats.attendance.presentDays} present`,
                      },
                      {
                        label: "Absences",
                        value: activityData.stats.attendance.absentDays,
                        detail: "All recorded absences",
                      },
                      {
                        label: "Late / Half Day",
                        value: `${activityData.stats.attendance.lateDays} / ${activityData.stats.attendance.halfDays}`,
                        detail: "Days",
                      },
                      {
                        label: "Under / On Target",
                        value: `${activityData.stats.attendance.undertimeDays} / ${activityData.stats.attendance.onTargetDays}`,
                        detail: "Days",
                      },
                      {
                        label: "Overtime Days",
                        value: activityData.stats.attendance.overtimeDays,
                        detail: "All recorded overtime",
                      },
                      {
                        label: "Hours Worked",
                        value: (activityData.stats.attendance.totalWorkedMinutes / 60).toFixed(1),
                        detail: "Recorded total",
                      },
                      {
                        label: "Leave Requests",
                        value: activityData.stats.leaves.totalRequests,
                        detail: `${activityData.stats.leaves.approved} approved · ${activityData.stats.leaves.pending} pending`,
                      },
                      {
                        label: "Requested Leave Days",
                        value: activityData.stats.leaves.requestedDays,
                        detail: "All leave requests",
                      },
                      {
                        label: "Approved Leave Days",
                        value: activityData.stats.leaves.approvedDays,
                        detail: "Working days",
                      },
                      {
                        label: "Leave Balance",
                        value: activityData.stats.leaves.balance?.entries
                          .map((entry) =>
                            entry.remaining === null
                              ? `${entry.name}: unlimited`
                              : `${entry.name}: ${entry.remaining}/${entry.total} days`,
                          )
                          .join(" · ") || "Not set",
                        detail: "Current leave policy balances",
                      },
                      {
                        label: "Tasks",
                        value: activityData.stats.tasks.total,
                        detail: `${activityData.stats.tasks.completed} complete · ${activityData.stats.tasks.open} open`,
                      },
                      {
                        label: "Task Completion",
                        value: `${activityData.stats.tasks.completionRate}%`,
                        detail: "Completed tasks",
                      },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                      >
                        <p className="text-[10px] font-semibold uppercase text-slate-500">
                          {t(stat.label)}
                        </p>
                        <p className="mt-1 text-lg font-bold text-slate-900">{stat.value}</p>
                        <p className="mt-1 text-[10px] text-slate-500">{t(stat.detail)}</p>
                      </div>
                    ))}
                  </div>
                </section>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <section>
                    <h4 className="mb-2 font-semibold text-slate-900">
                      {t("Recent Attendance")} ({activityData.stats.attendance.totalDays} {t("total")})
                    </h4>
                    {activityData.attendance.length ? (
                      <div className="space-y-1">
                        {activityData.attendance.map((record) => (
                          <div
                            key={record._id}
                            className="flex justify-between gap-3 rounded-lg bg-slate-50 p-2"
                          >
                            <span>                            {new Date(`${record.date}T00:00:00`).toLocaleDateString(locale)}</span>
                            <span className="capitalize text-right">
                              {t(record.status.replaceAll("_", " "))} ·{" "}
                              {((record.effectiveWorkedMinutes || 0) / 60).toFixed(1)} hrs
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-slate-500">{t("No attendance records.")}</p>
                    )}
                  </section>

                  <section>
                    <h4 className="mb-2 font-semibold text-slate-900">
                      {t("Recent & Upcoming Leave Requests")} (
                      {activityData.stats.leaves.totalRequests} {t("total")})
                    </h4>
                    {activityData.leaves.length ? (
                      <div className="space-y-1">
                        {activityData.leaves.map((leave) => (
                          <div
                            key={leave._id}
                            className={`flex justify-between gap-3 rounded-lg p-2 ${
                              leave._id === highlightedLeaveId
                                ? "border border-sky-300 bg-sky-50"
                                : "bg-slate-50"
                            }`}
                          >
                            <span>
                              {t(leave.leaveType)} · {new Date(`${leave.startDate}T00:00:00`).toLocaleDateString(locale)} – {new Date(`${leave.endDate}T00:00:00`).toLocaleDateString(locale)}
                              <span className="block text-slate-500">{leave.reason}</span>
                            </span>
                            <span className="shrink-0 text-right">
                              <span className="block font-semibold uppercase">{t(leave.status)}</span>
                              <span className="text-slate-500">
                                {new Intl.NumberFormat(locale).format(leave.workingDays)} {t("days")}
                              </span>
                              {leave.status === "APPROVED" &&
                                leave.startDate > new Date().toISOString().slice(0, 10) && (
                                  <button
                                    type="button"
                                    disabled={cancellingLeaveId !== null}
                                    onClick={() => void handleCancelApprovedLeave(leave)}
                                    className="mt-1 block rounded-md border border-rose-200 px-2 py-1 text-[10px] font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                                  >
                                    {cancellingLeaveId === leave._id
                                      ? t("Cancelling...")
                                      : t("Cancel leave")}
                                  </button>
                                )}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-slate-500">{t("No leave requests.")}</p>
                    )}
                  </section>

                  <section>
                    <h4 className="mb-2 font-semibold text-red-600">
                      {t("Recent Absences")} ({activityData.stats.attendance.absentDays} {t("total")})
                    </h4>
                    {activityData.absences.length ? (
                      <div className="space-y-1">
                        {activityData.absences.map((absence) => (
                          <div
                            key={absence._id}
                            className="flex justify-between rounded-lg bg-red-500/10 p-2 text-red-600"
                          >
                            <span>{absence.date}</span>
                            <span>{t("Absent")}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-slate-500">{t("No absences recorded.")}</p>
                    )}
                  </section>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">{t("Employee activity is unavailable.")}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
