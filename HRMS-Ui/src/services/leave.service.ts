import { apiClient } from './api.client';
import { ApiResponse } from '@/types/api.types';

export type LeaveType =
  | 'Casual leave'
  | 'Medical leave'
  | 'Earned leave'
  | 'Unpaid leave';

export type DurationType = 'Full Day' | 'First Half' | 'Second Half';
export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface LeaveBalanceData {
  _id?: string;
  employeeEmail: string;
  casualRemaining: number;
  casualTotal: number;
  medicalRemaining: number;
  medicalTotal: number;
  earnedRemaining: number;
  earnedTotal: number;
}

export interface LeaveWorkSchedule {
  offDay: number | null;
  shiftTitle: string | null;
}

export interface LeaveRequestPayload {
  employeeEmail?: string;
  employeeName?: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  durationType: DurationType;
  workingDays: number;
  reason: string;
  attachmentName?: string;
  attachmentUrl?: string;
  handoverPeer?: string;
  emergencyContact?: string;
}

export interface LeaveRequestRecord extends LeaveRequestPayload {
  _id: string;
  status: LeaveStatus;
  reviewerNote?: string;
  createdAt: string;
  updatedAt: string;
}

export const leaveService = {
  /**
   * Get the authenticated employee's assigned shift and weekly off day
   */
  async getWorkSchedule() {
    return apiClient.get<ApiResponse<LeaveWorkSchedule>>('/leave/work-schedule');
  },

  /**
   * Get employee leave quota balances from MongoDB
   */
  async getBalances() {
    return apiClient.get<ApiResponse<LeaveBalanceData>>('/leave/balances');
  },

  /**
   * Submit a new leave request to MongoDB
   */
  async applyLeave(
    data: Omit<LeaveRequestPayload, 'employeeEmail' | 'employeeName' | 'workingDays'>
  ) {
    return apiClient.post<ApiResponse<{ request: LeaveRequestRecord; balance: LeaveBalanceData }>>(
      '/leave/apply',
      data
    );
  },

  /**
   * Get employee's submitted leave request history
   */
  async getMyRequests() {
    return apiClient.get<ApiResponse<LeaveRequestRecord[]>>('/leave/my-requests');
  },
};

export default leaveService;
