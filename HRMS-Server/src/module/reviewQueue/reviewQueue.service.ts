import { Types } from 'mongoose'
import { LeaveBalance, LeaveRequest } from '../leave/leave.model.js'
import User from '../auth/user.model.js'
import { ensureMonthlyLeaveLimit } from '../leave/leave.service.js'
import { Resignation } from '../resignation/resignation.model.js'

export type ReviewQueueItemType = 'leave' | 'resignation'

export interface ReviewQueueItem {
  id: string
  type: ReviewQueueItemType
  title: string
  requesterName: string
  requesterEmail: string
  details: string
  submittedAt: Date | null
  status: string
}

export const getReviewQueueService = async (
  type?: ReviewQueueItemType
): Promise<ReviewQueueItem[]> => {
  const items: ReviewQueueItem[] = []

  if (!type || type === 'leave') {
    const leaves = await LeaveRequest.find({
      status: { $in: ['PENDING', 'pending'] }
    })
      .sort({ createdAt: -1 })
      .lean()

    for (const l of leaves as any[]) {
      items.push({
        id: String(l._id),
        type: 'leave',
        title: `Leave Request (${l.leaveType || 'Leave'})`,
        requesterName: l.employeeName || l.employeeEmail || 'Employee',
        requesterEmail: l.employeeEmail || '',
        details: l.reason || 'Pending leave approval',
        submittedAt: l.createdAt ?? null,
        status: l.status
      })
    }
  }

  if (!type || type === 'resignation') {
    const resignations = await Resignation.find({ status: 'pending' })
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .lean()

    for (const r of resignations as any[]) {
      const usr = r.userId || {}
      items.push({
        id: String(r._id),
        type: 'resignation',
        title: 'Resignation Request',
        requesterName: usr.name || 'Employee',
        requesterEmail: usr.email || '',
        details: r.reason || 'Pending resignation approval',
        submittedAt: r.createdAt ?? null,
        status: r.status
      })
    }
  }

  return items.sort((a, b) => {
    const timeA = a.submittedAt ? new Date(a.submittedAt).getTime() : 0
    const timeB = b.submittedAt ? new Date(b.submittedAt).getTime() : 0
    return timeB - timeA
  })
}

const getBalanceField = (leaveType: string) => {
  const normalizedType = leaveType.toLowerCase()
  return normalizedType.includes('medical')
    ? 'medicalRemaining'
    : normalizedType.includes('earned')
      ? 'earnedRemaining'
      : 'casualRemaining'
}

const getDeductedDays = (leave: {
  balanceDeductedDays?: number | undefined
  startDate: string
  endDate: string
  get?: (path: string) => unknown
}) => {
  if (leave.balanceDeductedDays !== undefined) return leave.balanceDeductedDays

  const legacyDays = leave.get?.('days')
  if (typeof legacyDays === 'number' && legacyDays > 0) return legacyDays

  return Math.max(
    1,
    Math.ceil(
      (new Date(leave.endDate).getTime() - new Date(leave.startDate).getTime()) /
        86400000
    ) + 1
  )
}

export const cancelApprovedLeaveService = async (
  id: string,
  reviewerId: string
) => {
  const today = new Date().toISOString().slice(0, 10)
  const updated = await LeaveRequest.findOneAndUpdate(
    { _id: id, status: 'APPROVED', startDate: { $gt: today } },
    {
      $set: {
        status: 'CANCELLED',
        reviewedBy: new Types.ObjectId(reviewerId),
        reviewedAt: new Date()
      }
    },
    { new: true }
  )

  if (!updated) {
    const existing = await LeaveRequest.findById(id)
    if (!existing) return null

    const message =
      existing.status !== 'APPROVED'
        ? 'Only approved leave requests can be cancelled'
        : 'Approved leave can only be cancelled before its start date'
    const error = new Error(message)
    Object.assign(error, { statusCode: 409 })
    throw error
  }

  if (updated.employeeEmail) {
    const days = getDeductedDays(updated)
    await LeaveBalance.findOneAndUpdate(
      { employeeEmail: updated.employeeEmail },
      { $inc: { [getBalanceField(updated.leaveType)]: days } },
      { upsert: true }
    )
  }

  return updated
}

export const processReviewQueueItemService = async (
  type: ReviewQueueItemType,
  id: string,
  action: 'approved' | 'rejected' | 'cancelled',
  reviewerId: string,
  reviewNotes?: string
) => {
  if (type === 'leave') {
    if (action === 'cancelled') {
      return cancelApprovedLeaveService(id, reviewerId)
    }

    if (action === 'approved') {
      const pendingRequest = await LeaveRequest.findOne({
        _id: id,
        status: { $in: ['PENDING', 'pending'] }
      })
        .select('employeeEmail')
        .lean()
      if (!pendingRequest) return null

      const employee = await User.findOne({ email: pendingRequest.employeeEmail })
        .select('shift')
        .populate({ path: 'shift', select: 'offDay' })
      if (!employee) {
        const error = new Error('Employee associated with leave request was not found')
        Object.assign(error, { statusCode: 404 })
        throw error
      }

      const shift = employee.shift as { offDay?: number } | null
      await ensureMonthlyLeaveLimit(
        pendingRequest.employeeEmail,
        shift?.offDay ?? null
      )
    }

    const updated = await LeaveRequest.findOneAndUpdate(
      { _id: id, status: { $in: ['PENDING', 'pending'] } },
      {
        $set: {
          status: action.toUpperCase(),
          reviewedBy: new Types.ObjectId(reviewerId),
          reviewedAt: new Date(),
          ...(reviewNotes !== undefined ? { reviewerNote: reviewNotes } : {})
        }
      },
      { new: true }
    )

    if (updated && action === 'approved' && updated.employeeEmail) {
      const days = getDeductedDays(updated)
      updated.balanceDeductedDays = days
      await updated.save()

      await LeaveBalance.findOneAndUpdate(
        { employeeEmail: updated.employeeEmail },
        { $inc: { [getBalanceField(updated.leaveType)]: -days } },
        { upsert: true }
      )
    }

    return updated
  }

  if (action === 'cancelled') {
    const error = new Error('Resignation requests cannot be cancelled from the leave queue')
    Object.assign(error, { statusCode: 400 })
    throw error
  }

  return await Resignation.findByIdAndUpdate(
    id,
    {
      $set: {
        status: action,
        reviewedBy: new Types.ObjectId(reviewerId),
        reviewedAt: new Date(),
        ...(reviewNotes !== undefined ? { reviewNotes } : {})
      }
    },
    { new: true }
  )
}
