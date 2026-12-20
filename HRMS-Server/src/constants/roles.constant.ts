export const SYSTEM_ROLES = ['admin', 'hr', 'employee'] as const;

export type SystemRole = (typeof SYSTEM_ROLES)[number];

export const isAdminRoleName = (role?: string | null) =>
  role?.trim().toLowerCase() === 'admin'

export const isSystemRoleName = (role?: string | null) =>
  Boolean(role && SYSTEM_ROLES.some(systemRole => systemRole.toLowerCase() === role.trim().toLowerCase()))

export const normalizeSystemRoleName = (role: string) =>
  role.trim().toLowerCase()

export const normalizeRole = (role?: string | null): SystemRole => {
  if (!role) return 'employee';
  const clean = role.trim().toLowerCase();
  if (clean === 'admin' || clean === 'super admin' || clean === 'superadmin') return 'admin';
  if (clean === 'hr' || clean === 'hrmanager' || clean === 'hr manager') return 'hr';
  if (clean === 'employee' || clean === 'employe' || clean === 'staff') return 'employee';
  return 'employee';
};
