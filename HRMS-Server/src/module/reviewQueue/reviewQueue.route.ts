import { Router } from 'express'
import { verifyUser } from '../../middlewares/verifyUser.middleware.js'
import {
  getReviewQueueController,
  processReviewQueueItemController
} from './reviewQueue.controller.js'
import { LeaveRequest } from '../leave/leave.model.js'
import { Resignation } from '../resignation/resignation.model.js'

const router: Router = Router()

router.get('/', verifyUser, getReviewQueueController)
router.post('/:type/:id/process', verifyUser, processReviewQueueItemController)
router.delete('/:type/:id', verifyUser, async (req, res, next) => {
  try {
    if (!['Admin', 'HR'].includes(req.userRole || '')) {
      return res.status(403).json({ success: false, message: 'Forbidden' })
    }
    const { type, id } = req.params
    if (type === 'leave') {
      await LeaveRequest.findByIdAndDelete(id)
    } else if (type === 'resignation') {
      await Resignation.findByIdAndDelete(id)
    }
    res.status(200).json({ success: true, message: 'Deleted successfully' })
  } catch (error) {
    next(error)
  }
})

export const reviewQueueRoutes = router
export default router
