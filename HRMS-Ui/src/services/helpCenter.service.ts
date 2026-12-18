import apiClient from "./api.client";
import { ApiResponse } from "@/types/api.types";

export interface SupportTicket {
  _id: string;
  subject: string;
  category: "IT" | "HR" | "Payroll" | "General";
  description: string;
  status: "open" | "in_progress" | "resolved";
  createdAt: string;
}

export const helpCenterService = {
  createTicket: (payload: {
    subject: string;
    category: SupportTicket["category"];
    description: string;
  }) => apiClient.post<ApiResponse<SupportTicket>>("/help-center/tickets", payload),

  getMyTickets: () =>
    apiClient.get<ApiResponse<SupportTicket[]>>("/help-center/tickets/my"),
};

export default helpCenterService;
