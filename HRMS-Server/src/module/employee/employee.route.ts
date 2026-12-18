import { Router } from 'express'
import { employeeController } from './employee.controller.js'
import { verifyUser } from '../../middlewares/verifyUser.middleware.js'
import verifyPermissions from '../../middlewares/verifyPermissions.middleware.js'
import { User } from '../auth/user.model.js'

const router = Router()

router.put('/me', verifyUser, async (req, res, next) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' })
    }
    const { name } = req.body
    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Username is required'
      })
    }

    const updated = await User.findByIdAndUpdate(
      req.userId,
      { $set: { name: name.trim() } },
      { new: true }
    )
    res.status(200).json({ success: true, data: updated })
  } catch (error) {
    next(error)
  }
})

router.get(
  '/',
  verifyUser,
  verifyPermissions(['readEmployeeList']),
  employeeController.getAllEmployees
)

router.get(
  '/:id/activity',
  verifyUser,
  verifyPermissions(['readEmployee']),
  employeeController.getEmployeeActivity
)

router.get(
  '/:id',
  verifyUser,
  verifyPermissions(['readEmployee']),
  employeeController.getEmployeeById
)

router.post(
  '/',
  verifyUser,
  verifyPermissions(['createEmployee']),
  employeeController.createEmployee
)

router.put(
  '/:id',
  verifyUser,
  verifyPermissions(['updateEmployee']),
  employeeController.updateEmployee
)

router.delete(
  '/:id',
  verifyUser,
  verifyPermissions(['deleteEmployee']),
  employeeController.deleteEmployee
)

export const employeeRoutes = router
export default employeeRoutes

