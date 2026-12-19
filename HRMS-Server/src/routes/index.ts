import { Router } from 'express'
import { assetRoutes } from '../module/asset/asset.route.js'
import { departmentRoutes } from '../module/department/department.route.js'
import { departmentAssignRoutes } from '../module/departmentAssign/departmentAssign.route.js'
import { authRoutes } from '../module/auth/auth.route.js'
import { healthRoutes } from '../module/health/health.route.js'
import { attendanceRoutes } from '../module/attendance/attendance.route.js'
import { taskRoutes } from '../module/task/task.route.js'
import { payrollRoutes } from '../module/payroll/payroll.route.js'
import { dashboardRoutes } from '../module/dashboard/dashboard.route.js'
import { leaveRoutes } from '../module/leave/leave.route.js'
import { roleRoutes } from '../module/role/role.route.js'
import holidayRoute from '../module/shiftHoliday/holiday/holiday.route.js'
import shiftRouter from '../module/shiftHoliday/shift/shift.route.js'
import { employeeRoutes } from '../module/employee/employee.route.js'
import { auditLogRoutes } from '../module/auditLog/auditLog.route.js'
import { settingsRoutes } from '../module/settings/settings.route.js'
import { recycleBinRoutes } from '../module/recycleBin/recycleBin.route.js'
import { resignationRoutes } from '../module/resignation/resignation.route.js'
import { reviewQueueRoutes } from '../module/reviewQueue/reviewQueue.route.js'
import { offboardingRoutes } from '../module/offboarding/offboarding.route.js'
import { reportsRoutes } from '../module/reports/reports.route.js'
import { helpCenterRoutes } from '../module/helpCenter/helpCenter.route.js'
import { searchRoutes } from '../module/search/search.route.js'
import notificationRoutes from '../module/notification/notification.route.js'

const router: Router = Router()

// Register module routes
router.use('/employees', employeeRoutes)
router.use('/audit-logs', auditLogRoutes)
router.use('/attendance', attendanceRoutes)
router.use('/tasks', taskRoutes)
router.use('/payslip', payrollRoutes)
router.use('/payroll', payrollRoutes)
router.use('/dashboard', dashboardRoutes)
router.use('/leave', leaveRoutes)
router.use('/roles', roleRoutes)
router.use('/assets', assetRoutes)
router.use('/holidays', holidayRoute)
router.use('/shifts', shiftRouter)

router.use('/departments', departmentRoutes)
router.use('/department-assign', departmentAssignRoutes)
router.use('/settings', settingsRoutes)
router.use('/recycle-bin', recycleBinRoutes)
router.use('/resignations', resignationRoutes)
router.use('/review-queue', reviewQueueRoutes)
router.use('/offboarding', offboardingRoutes)
router.use('/reports', reportsRoutes)
router.use('/help-center', helpCenterRoutes)
router.use('/search', searchRoutes)
router.use('/notifications', notificationRoutes)
router.use('/health', healthRoutes)
router.use('/', authRoutes)

export const rootRouter = router
export default router
