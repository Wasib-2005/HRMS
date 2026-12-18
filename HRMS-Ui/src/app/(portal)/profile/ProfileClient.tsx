"use client";

import { useState, type FormEvent } from "react";
import { useAuth } from "@/hooks/useAuth";
import apiClient from "@/services/api.client";

export default function ProfileClient() {
  const { user, role, loading, refresh } = useAuth();

  if (loading) {
    return <div className="p-6 text-slate-500">Loading profile...</div>;
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-xl font-bold text-slate-900">My Profile</h2>
        <p className="text-xs text-slate-500">Manage your personal credentials and view assigned privileges</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-400">Username</label>
            <p className="font-semibold text-slate-800">{user?.name || "N/A"}</p>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-400">Email Address</label>
            <p className="font-semibold text-slate-800">{user?.email}</p>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-400">System Role</label>
            <p className="font-semibold text-sky-600">{role}</p>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-400">Account ID</label>
            <p className="font-mono text-xs text-slate-500">{user?.id}</p>
          </div>
        </div>
      </div>

      {user?.mustChangePassword !== false && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          Please change your password to secure your account. This reminder will
          remain until your password is changed.
        </div>
      )}

      <ProfileUpdateForms
        initialName={user?.name || ""}
        refreshUser={refresh}
      />
    </div>
  );
}

function ProfileUpdateForms({
  initialName,
  refreshUser,
}: {
  initialName: string;
  refreshUser: () => Promise<void>;
}) {
  const [name, setName] = useState(initialName);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleUpdateName = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      await apiClient.put("/employees/me", { name: name.trim() });
      await refreshUser();
      window.dispatchEvent(new Event("auth-user-updated"));
      setMsg({ type: "success", text: "Username updated successfully." });
    } catch {
      setMsg({ type: "error", text: "Failed to update username." });
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      await apiClient.post("/profile/password", { currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      await refreshUser();
      window.dispatchEvent(new Event("auth-user-updated"));
      setMsg({ type: "success", text: "Password changed successfully." });
    } catch {
      setMsg({ type: "error", text: "Failed to change password. Check your current password." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 mt-6">
      {msg && (
        <div
          className={`px-4 py-3 rounded-xl text-sm border ${
            msg.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-700"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {msg.text}
        </div>
      )}

      <form
        onSubmit={handleUpdateName}
        className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
      >
        <h3 className="text-sm font-bold text-slate-900">Update Username</h3>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter new username"
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50"
          >
            Save Username
          </button>
        </div>
      </form>

      <form
        id="change-password"
        onSubmit={handleChangePassword}
        className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
      >
        <h3 className="text-sm font-bold text-slate-900">Change Password</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current password"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (min 8 chars)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 disabled:opacity-50"
          >
            Update Password
          </button>
        </div>
      </form>
    </div>
  );
}
