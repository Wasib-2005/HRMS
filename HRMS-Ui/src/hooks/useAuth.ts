"use client";

import { useEffect, useState, useCallback } from "react";
import { getMe } from "@/lib/auth";
import { AuthUser } from "@/types/auth.types";

/**
 * Normalizes legacy system role values while preserving lowercase role names.
 */
export function normalizeRole(role?: string | null): string {
  if (!role) return "employee";
  const clean = role.trim().toLowerCase();
  if (clean === "admin" || clean === "super admin" || clean === "superadmin") return "admin";
  if (clean === "hr" || clean === "hrmanager" || clean === "hr manager") return "hr";
  if (clean === "employee" || clean === "employe" || clean === "staff") return "employee";
  return clean;
}

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [roleName, setRoleName] = useState("employee");
  const [permissions, setPermissions] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  const fetchUser = useCallback(async () => {
    try {
      const session = await getMe();
      if (session?.user) {
        const rawRole = (session.user.role || "employee").toString().trim();
        const resolvedRole = normalizeRole(rawRole);
        setRoleName(resolvedRole);
        setPermissions(session.user.permissions || {});
        setUser({ ...session.user, role: resolvedRole });
      } else {
        setUser(null);
        setRoleName("employee");
        setPermissions({});
      }
    } catch {
      setUser(null);
      setRoleName("employee");
      setPermissions({});
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(fetchUser);
  }, [fetchUser]);

  const isAdmin = roleName === "admin";
  const isHR = roleName === "hr";
  const isEmployee = roleName === "employee";

  return {
    user,
    role: roleName,
    permissions,
    isAdmin,
    isSuperAdmin: isAdmin, // Backward compatibility alias
    isHR,
    isEmployee,
    loading,
    refresh: fetchUser,
  };
}

export default useAuth;
