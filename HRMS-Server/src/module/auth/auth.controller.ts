import type { Request, Response, NextFunction } from 'express'
import { fromNodeHeaders, toNodeHandler } from 'better-auth/node'
import { auth } from '../../config/auth.config.js'
import { authService } from './auth.service.js'
import { User } from './user.model.js'

export const getMeController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const session = await authService.getSession(fromNodeHeaders(req.headers))

    if (!session) {
      res.status(401).json({ message: 'Unauthorized' })
      return
    }

    res.json(session)
  } catch (error) {
    next(error)
  }
}

export const betterAuthHandler = toNodeHandler(auth)

export const changePasswordController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { currentPassword, newPassword } = req.body
    if (
      typeof currentPassword !== 'string' ||
      typeof newPassword !== 'string' ||
      newPassword.length < 8
    ) {
      return res.status(400).json({
        success: false,
        message: 'Current password and a new password of at least 8 characters are required'
      })
    }

    await auth.api.changePassword({
      headers: fromNodeHeaders(req.headers),
      body: { currentPassword, newPassword }
    })

    const updateResult = await User.updateOne(
      { _id: req.userId },
      { $set: { mustChangePassword: false } }
    )
    if (updateResult.matchedCount !== 1) {
      throw new Error('Unable to update password-change status')
    }

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully'
    })
  } catch (error) {
    next(error)
  }
}

export const setupFirstAdminController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const existingCount = await User.countDocuments()
    if (existingCount > 0) {
      return res.status(403).json({
        success: false,
        message: 'Users already exist'
      })
    }

    const { email, password } = req.body
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      })
    }

    const name = String(email).split('@')[0] || 'Admin'
    const result = await auth.api.signUpEmail({
      body: { email, password, name }
    })

    return res.status(201).json({
      success: true,
      message: 'First Super Admin created',
      data: result.user
    })
  } catch (error) {
    next(error)
  }
}

export const authController = {
  getMe: getMeController,
  betterAuthHandler,
  changePassword: changePasswordController,
  setupFirstAdmin: setupFirstAdminController
}

export default authController
