import apiClient from "./api.client";
import { ApiResponse } from "@/types/api.types";

export interface ReportsSummary {
  headcount: {
    totalEmployees: number;
    activeEmployees: number;
    totalDepartments: number;
  };
  leave: {
    pendingRequests: number;
    approvedRequests: number;
  };
  turnover: {
    totalResignations: number;
    approvedResignations: number;
    turnoverRatePercent: number;
  };
  generatedAt: string;
}

export const reportsService = {
  getSummary: () =>
    apiClient.get<ApiResponse<ReportsSummary>>("/reports/summary"),
};

export default reportsService;
