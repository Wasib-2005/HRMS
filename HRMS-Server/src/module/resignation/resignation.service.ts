import { Types } from 'mongoose'
import type { IResignation, ResignationStatus } from './resignation.interface.js'
import { Resignation } from './resignation.model.js'

export const createResignationService = async (
  userId: string,
  payload: Pick<IResignation, 'reason' | 'lastWorkingDate' | 'noticePeriodDays' | 'comments'>
) => {
  return await Resignation.create({
    userId: new Types.ObjectId(userId),
    reason: payload.reason,
    lastWorkingDate: payload.lastWorkingDate,
    noticePeriodDays: payload.noticePeriodDays ?? 30,
    comments: payload.comments ?? '',
    status: 'pending'
  })
}

export const getMyResignationsService = async (userId: string) => {
  return await Resignation.find({ userId: new Types.ObjectId(userId) })
    .sort({ createdAt: -1 })
    .lean()
}

export const getAllResignationsService = async () => {
  return await Resignation.find()
    .populate('userId', 'name email')
    .sort({ createdAt: -1 })
    .lean()
}

export const updateResignationStatusService = async (
  id: string,
  status: ResignationStatus,
  reviewerId: string,
  reviewNotes?: string
) => {
  return await Resignation.findByIdAndUpdate(
    id,
    {
      $set: {
        status,
        reviewedBy: new Types.ObjectId(reviewerId),
        reviewedAt: new Date(),
        ...(reviewNotes !== undefined ? { reviewNotes } : {})
      }
    },
    { new: true }
  )
}

export const withdrawResignationService = async (id: string, userId: string) => {
  return await Resignation.findOneAndUpdate(
    { _id: id, userId: new Types.ObjectId(userId), status: 'pending' },
    { $set: { status: 'withdrawn' } },
    { new: true }
  )
}
