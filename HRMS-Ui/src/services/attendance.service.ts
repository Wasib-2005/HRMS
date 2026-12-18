import { apiClient } from './api.client';
import { ApiResponse } from '@/types/api.types';
import { AttendanceRecord, AttendanceDevice, PunchType } from '@/types/attendance.types';

export interface AttendanceRosterRecord {
  id: string;
  name: string;
  email: string;
  department: string;
  shiftName: string;
  checkIn: string | null;
  checkOut: string | null;
  breakMinutes: number | null;
  effectiveWorkedMinutes: number | null;
  deviceName: string;
  verifyMode: string;
  status: string;
}

export const attendanceService = {
  /**
   * Get user's attendance for today
   */
  async getToday(date?: string) {
    const params = date ? `?date=${encodeURIComponent(date)}` : '';
    return apiClient.get<ApiResponse<AttendanceRecord>>(`/attendance/today${params}`);
  },

  /**
   * Get attendance logs history
   */
  async getHistory(limit = 30) {
    return apiClient.get<ApiResponse<AttendanceRecord[]>>(`/attendance/history?limit=${limit}`);
  },

  /**
   * Get the authenticated user's attendance records for a calendar month
   */
  async getHistoryForMonth(month: string) {
    return apiClient.get<ApiResponse<AttendanceRecord[]>>(
      `/attendance/history?month=${encodeURIComponent(month)}`
    );
  },

  /**
   * List connected hardware devices
   */
  async getDevices() {
    return apiClient.get<ApiResponse<AttendanceDevice[]>>('/attendance/devices');
  },

  async getRoster() {
    return apiClient.get<ApiResponse<AttendanceRosterRecord[]>>('/attendance/roster');
  },

  /**
   * Record a punch for the authenticated portal user
   */
  async pushLivePunch(punchType: PunchType) {
    return apiClient.post<ApiResponse<AttendanceRecord>>('/attendance/live-punch', { punchType });
  }
};

export default attendanceService;
