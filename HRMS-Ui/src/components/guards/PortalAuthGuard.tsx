"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { getMe, signOut } from "@/lib/auth";
import { ApiError } from "@/services/api.client";
import type { AppRole } from "@/types/auth.types";

const routeAccessRules: Array<{
  path: string;
  permission?: string;
  roles?: AppRole[];
}> = [
  { path: "/employees", permission: "readEmployeeList" },
  { path: "/roles", permission: "readRoleList" },
  { path: "/departments", permission: "readDepartmentList" },
  { path: "/assets", permission: "readAssetList" },
  { path: "/holidays", permission: "readHolidayList" },
  { path: "/shifts", permission: "readShift" },
  { path: "/review-queue", roles: ["admin", "hr"] },
  { path: "/offboarding", roles: ["admin", "hr"] },
  { path: "/reports", roles: ["admin", "hr"] },
  { path: "/admin/recycle-bin", roles: ["admin"] },
  { path: "/audit-log", roles: ["admin"] },
  { path: "/system-settings", roles: ["admin"] },
];

export default function PortalAuthGuard({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const router = useRouter();
  const pathname = usePathname();
  const [isChecking, setIsChecking] = useState(true);
  const [accessDeniedMessage, setAccessDeniedMessage] = useState("");
  const [logoutError, setLogoutError] = useState("");

  const handleLogout = async () => {
    setLogoutError("");
    try {
      await signOut();
      router.replace("/login");
      router.refresh();
    } catch (error) {
      setLogoutError(
        error instanceof Error ? error.message : "Unable to log out. Please try again.",
      );
    }
  };

  useEffect(() => {
    let active = true;

    getMe()
      .then((session) => {
        if (!active) return;
        if (!session?.user) {
          router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
          return;
        }
        if (
          session.user.mustChangePassword !== false &&
          pathname !== "/profile"
        ) {
          router.replace("/profile#change-password");
          return;
        }

        const role = (session.user.role || "employee").trim().toLowerCase();
        const rule = routeAccessRules.find(({ path }) =>
          pathname === path || pathname.startsWith(`${path}/`)
        );
        if (
          rule &&
          (rule.roles && !rule.roles.includes(role as AppRole) ||
            rule.permission &&
              role !== "admin" &&
              !session.user.permissions?.[rule.permission])
        ) {
          router.replace("/dashboard");
        }
      })
      .catch((error: unknown) => {
        if (active) {
          if (error instanceof ApiError && error.code === "ACCOUNT_ACCESS_REVOKED") {
            setAccessDeniedMessage(error.message);
            return;
          }
          router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
        }
      })
      .finally(() => {
        if (active) {
          setIsChecking(false);
        }
      });

    return () => {
      active = false;
    };
  }, [pathname, router]);

  if (accessDeniedMessage) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">Access unavailable</h1>
          <p className="mt-3 text-sm text-slate-600">{accessDeniedMessage}</p>
          {logoutError && (
            <p role="alert" className="mt-4 text-sm text-red-700">{logoutError}</p>
          )}
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="mt-6 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
          >
            Log out
          </button>
        </section>
      </main>
    );
  }

  if (isChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white text-slate-500">
        <div className="flex flex-col items-center gap-3">
          <span className="loading loading-spinner loading-md text-sky-600"></span>
          <p className="text-sm">Verifying session...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
