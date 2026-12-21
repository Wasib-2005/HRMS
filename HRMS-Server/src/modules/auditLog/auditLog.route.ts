import { Router } from 'express'
import { auditLogController } from './auditLog.controller.js'
import { verifyUser } from '../../middlewares/verifyUser.middleware.js'
import { requireRoles } from '../../middlewares/requireRoles.middleware.js'

const router = Router()

router.get('/', verifyUser, requireRoles('admin'), auditLogController.getAuditLogs)
router.get('/:id', verifyUser, requireRoles('admin'), auditLogController.getAuditLogById)

export const auditLogRoutes = router
export default router

