import apiClient from "./api.client";
import { ApiResponse } from "@/types/api.types";
import { AuditLogRecord, AuditLogFilterParams } from "@/types/auditLog.types";

export const auditLogService = {
  getAll: (params?: AuditLogFilterParams) =>
    apiClient.get<ApiResponse<AuditLogRecord[]>>("/audit-logs", { params }),

  getById: (id: string) =>
    apiClient.get<ApiResponse<AuditLogRecord>>(`/audit-logs/${id}`),
};

export default auditLogService;

