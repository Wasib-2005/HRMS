import type { NextFunction, Request, Response } from 'express'
import {
  getReviewQueueService,
  processReviewQueueItemService,
  type ReviewQueueItemType
} from './reviewQueue.service.js'

const VALID_TYPES: ReviewQueueItemType[] = ['leave', 'resignation']

export const getReviewQueueController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!['Admin', 'HR'].includes(req.userRole || '')) {
      return res.status(403).json({
        success: false,
        message: 'Only Admin or HR can access the review queue'
      })
    }
    const typeParam = req.query.type as string | undefined
    if (typeParam && !VALID_TYPES.includes(typeParam as ReviewQueueItemType)) {
      return res.status(400).json({ success: false, message: 'Invalid type' })
    }
    const data = await getReviewQueueService(
      typeParam as ReviewQueueItemType | undefined
    )
    res.status(200).json({ success: true, data })
  } catch (error) {
    next(error)
  }
}

export const processReviewQueueItemController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!['Admin', 'HR'].includes(req.userRole || '') || !req.userId) {
      return res.status(403).json({
        success: false,
        message: 'Only Admin or HR can process review queue items'
      })
    }
    const type = String(req.params.type) as ReviewQueueItemType
    const id = String(req.params.id)
    const { action, reviewNotes } = req.body

    if (!VALID_TYPES.includes(type)) {
      return res.status(400).json({ success: false, message: 'Invalid type' })
    }
    if (!['approved', 'rejected', 'cancelled'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Action must be approved, rejected, or cancelled'
      })
    }
    if (action === 'cancelled' && type !== 'leave') {
      return res.status(400).json({
        success: false,
        message: 'Only leave requests can be cancelled'
      })
    }

    const data = await processReviewQueueItemService(
      type,
      id,
      action,
      req.userId,
      reviewNotes
    )
    if (!data) {
      return res.status(404).json({ success: false, message: 'Item not found' })
    }

    res.status(200).json({
      success: true,
      message: `Item ${action} successfully`,
      data
    })
  } catch (error) {
    next(error)
  }
}
