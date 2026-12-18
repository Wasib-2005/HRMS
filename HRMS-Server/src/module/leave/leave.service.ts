import { LeaveRequest, LeaveBalance } from './leave.model.js';
import User from '../auth/user.model.js';
import type { ILeaveRequest } from './leave.interface.js';

type CreateLeaveRequestInput = Omit<
  ILeaveRequest,
  '_id' | 'status' | 'createdAt' | 'updatedAt' | 'employeeEmail' | 'employeeName' | 'workingDays'
>;

const MAX_MONTHLY_LEAVE_DAYS = 6;
const ACTIVE_LEAVE_STATUSES = ['PENDING', 'pending', 'APPROVED', 'approved'];

const failRequest = (message: string, statusCode: number): never => {
  const error = new Error(message);
  Object.assign(error, { statusCode });
  throw error;
};

const parseDateOnly = (value: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return failRequest('Leave dates must use YYYY-MM-DD format.', 400);

  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  if (date.toISOString().slice(0, 10) !== value) {
    failRequest('Leave date is invalid.', 400);
  }
  return date;
};

const getEmployeeSchedule = async (userId: string) => {
  const user = await User.findOne({ _id: userId })
    .select('name email shift')
    .populate({ path: 'shift', select: 'shiftTitle offDay' });

  if (!user) return failRequest('Employee not found.', 404);

  const shift = user.shift as { shiftTitle?: string; offDay?: number } | null;
  return {
    user,
    offDay: shift?.offDay ?? null,
    shiftTitle: shift?.shiftTitle ?? null,
  };
};

const getWorkingDaysByMonth = (
  startDate: string,
  endDate: string,
  durationType: ILeaveRequest['durationType'],
  offDay: number | null,
) => {
  if (!['Full Day', 'First Half', 'Second Half'].includes(durationType)) {
    failRequest('Duration type is invalid.', 400);
  }

  const start = parseDateOnly(startDate);
  const end = parseDateOnly(endDate);

  if (start > end) failRequest('End date must be on or after start date.', 400);
  if (durationType !== 'Full Day' && startDate !== endDate) {
    failRequest('Half-day leave must be requested for a single date.', 400);
  }

  const workingDaysByMonth = new Map<string, number>();
  for (
    let timestamp = start.getTime();
    timestamp <= end.getTime();
    timestamp += 86400000
  ) {
    const date = new Date(timestamp);
    const weekday = date.getUTCDay() || 7;
    if (weekday !== offDay) {
      const month = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
      workingDaysByMonth.set(month, (workingDaysByMonth.get(month) || 0) + 1);
    }
  }

  if (durationType !== 'Full Day' && workingDaysByMonth.size > 0) {
    const month = startDate.slice(0, 7);
    workingDaysByMonth.clear();
    workingDaysByMonth.set(month, 0.5);
  }
  if (workingDaysByMonth.size === 0) {
    failRequest('Selected dates contain no working days for your assigned shift.', 400);
  }

  return workingDaysByMonth;
};

export const ensureMonthlyLeaveLimit = async (
  employeeEmail: string,
  offDay: number | null,
  proposedDaysByMonth?: ReadonlyMap<string, number>,
) => {
  const requests = await LeaveRequest.find({
    employeeEmail,
    status: { $in: ACTIVE_LEAVE_STATUSES },
  })
    .select('startDate endDate durationType')
    .lean();
  const monthlyTotals = new Map<string, number>();

  for (const request of requests) {
    const daysByMonth = getWorkingDaysByMonth(
      request.startDate,
      request.endDate,
      request.durationType,
      offDay,
    );
    for (const [month, days] of daysByMonth) {
      monthlyTotals.set(month, (monthlyTotals.get(month) || 0) + days);
    }
  }

  if (proposedDaysByMonth) {
    for (const [month, days] of proposedDaysByMonth) {
      monthlyTotals.set(month, (monthlyTotals.get(month) || 0) + days);
    }
  }

  for (const [month, days] of monthlyTotals) {
    if (days > MAX_MONTHLY_LEAVE_DAYS) {
      failRequest(
        `The maximum is ${MAX_MONTHLY_LEAVE_DAYS} working leave days per calendar month. ${month} would total ${days} days.`,
        409,
      );
    }
  }
};

export const leaveService = {
  /**
   * Get an employee's assigned shift schedule
   */
  async getWorkSchedule(userId: string) {
    const { offDay, shiftTitle } = await getEmployeeSchedule(userId);
    return { offDay, shiftTitle };
  },

  /**
   * Get employee leave balance, seeding default quota if empty
   */
  async getBalances(employeeEmail: string) {
    let balance = await LeaveBalance.findOne({ employeeEmail });

    if (!balance) {
      balance = await LeaveBalance.create({
        employeeEmail,
        casualRemaining: 8,
        casualTotal: 12,
        medicalRemaining: 6,
        medicalTotal: 10,
        earnedRemaining: 12,
        earnedTotal: 18,
      });
    }

    return balance;
  },

  /**
   * Create a new leave request in MongoDB
   */
  async createRequest(data: CreateLeaveRequestInput, userId: string) {
    const { user, offDay } = await getEmployeeSchedule(userId);
    const workingDaysByMonth = getWorkingDaysByMonth(
      data.startDate,
      data.endDate,
      data.durationType,
      offDay,
    );
    const workingDays = Array.from(workingDaysByMonth.values()).reduce(
      (total, days) => total + days,
      0,
    );
    await ensureMonthlyLeaveLimit(user.email, offDay, workingDaysByMonth);

    // Check balance
    const balance = await this.getBalances(user.email);

    const request = new LeaveRequest({
      ...data,
      employeeEmail: user.email,
      employeeName: user.name || user.email,
      workingDays,
      status: 'PENDING',
    });

    const saved = await request.save();

    // Optionally deduct balance preview or hold quota
    return {
      request: saved,
      balance,
    };
  },

  /**
   * Get employee's submitted leave requests
   */
  async getMyRequests(employeeEmail: string) {
    return LeaveRequest.find({ employeeEmail }).sort({ createdAt: -1 });
  },

  /**
   * Get all organization leave requests (for HR / Admin)
   */
  async getAllRequests() {
    return LeaveRequest.find().sort({ createdAt: -1 });
  },
};

export default leaveService;
