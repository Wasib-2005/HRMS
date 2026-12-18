"use client";

import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import settingsService, { UserSettingsData } from "@/services/settings.service";

const DEFAULT_USER_SETTINGS: UserSettingsData = {
  theme: "light",
  emailNotifications: true,
  pushNotifications: true,
  language: "en",
  dateFormat: "YYYY-MM-DD",
};

export default function SettingsPage() {
  const [form, setForm] = useState<UserSettingsData>(DEFAULT_USER_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const applyPreferences = (prefs: UserSettingsData) => {
    const root = document.documentElement;
    const isDark =
      prefs.theme === "dark" ||
      (prefs.theme === "system" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
    root.classList.toggle("dark", isDark);
    root.lang = prefs.language || "en";
    localStorage.setItem("hrms_theme", prefs.theme);
    localStorage.setItem("hrms_lang", prefs.language);
  };

  useEffect(() => {
    settingsService
      .getUserSettings()
      .then((res) => {
        if (res.data) {
          const loaded: UserSettingsData = {
            theme: res.data.theme ?? "light",
            emailNotifications: res.data.emailNotifications ?? true,
            pushNotifications: res.data.pushNotifications ?? true,
            language: res.data.language ?? "en",
            dateFormat: res.data.dateFormat ?? "YYYY-MM-DD",
          };
          setForm(loaded);
          applyPreferences(loaded);
        }
      })
      .catch(() => {
        setMessage({ type: "error", text: "Failed to load user settings." });
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await settingsService.updateUserSettings(form);
      applyPreferences(form);
      setMessage({
        type: "success",
        text: "Preferences saved successfully.",
      });
    } catch {
      setMessage({ type: "error", text: "Failed to save preferences." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Settings | EuITSols HRMS</title>
      </Helmet>

      <div className="space-y-6 max-w-3xl">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Settings</h2>
          <p className="text-xs text-slate-500">
            Manage your personal preferences, notifications, and display format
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

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5"
        >
          {loading ? (
            <p className="text-sm text-slate-500">Loading preferences...</p>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Theme
                  </label>
                  <select
                    value={form.theme}
                    onChange={(e) =>
                      setForm({ ...form, theme: e.target.value as UserSettingsData["theme"] })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                    <option value="system">System</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Language
                  </label>
                  <select
                    value={form.language}
                    onChange={(e) => setForm({ ...form, language: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    <option value="en">English</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Date Format
                  </label>
                  <select
                    value={form.dateFormat}
                    onChange={(e) => setForm({ ...form, dateFormat: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                  </select>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">Notifications</h3>
                <label className="flex items-center gap-3 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.emailNotifications}
                    onChange={(e) =>
                      setForm({ ...form, emailNotifications: e.target.checked })
                    }
                    className="rounded border-slate-300"
                  />
                  Email notifications
                </label>
                <label className="flex items-center gap-3 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.pushNotifications}
                    onChange={(e) =>
                      setForm({ ...form, pushNotifications: e.target.checked })
                    }
                    className="rounded border-slate-300"
                  />
                  Push notifications
                </label>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Preferences"}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </>
  );
}
