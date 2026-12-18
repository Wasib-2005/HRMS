import { Router } from 'express'
import {
  getMeController,
  betterAuthHandler,
  changePasswordController,
  setupFirstAdminController
} from './auth.controller.js'
import { verifyUser } from '../../middlewares/verifyUser.middleware.js'

const router = Router()

router.get('/me', getMeController)
router.post('/profile/password', verifyUser, changePasswordController)
router.post('/setup-admin', setupFirstAdminController)

export const authRoutes = router
export { betterAuthHandler }
export default router
