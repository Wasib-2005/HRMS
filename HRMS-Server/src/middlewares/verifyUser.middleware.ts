import type { NextFunction, Request, Response } from 'express'
import { fromNodeHeaders } from 'better-auth/node'
import { auth } from '../config/auth.config.js'
import User from '../modules/auth/user.model.js'
import { normalizeRolePermissions } from '../constants/permissions.constant.js'
import { normalizeSystemRoleName } from '../constants/roles.constant.js'
import { getRoleAuthorizationData } from '../modules/role/role.service.js'

export const verifyUserMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers)
    })

    if (!session) {
      res.status(401).json({ message: 'Unauthorized' })
      return
    }

    const dbUser: any = await User.findById(session.user.id)
      .select('name email role status isDeleted mustChangePassword')
      .lean()
    if (!dbUser || dbUser.status !== 'active' || dbUser.isDeleted === true) {
      res.status(403).json({
        success: false,
        code: 'ACCOUNT_ACCESS_REVOKED',
        message: "You don't have permission to access this site. Contact Human Resources or an administrator."
      })
      return
    }

    req.userId = session.user.id
    req.username = dbUser.name || dbUser.email
    req.userEmail = dbUser.email

    const storedRole = dbUser.role || 'employee'
    const userRole = normalizeSystemRoleName(storedRole)
    req.userRole = userRole

    const requestedPath = req.originalUrl.split('?')[0]
    const isPasswordChangeRoute =
      req.method === 'POST' && requestedPath === '/api/profile/password'
    const isSessionLookup = req.method === 'GET' && requestedPath === '/api/me'
    if (dbUser.mustChangePassword && !isPasswordChangeRoute && !isSessionLookup) {
      res.status(403).json({
        success: false,
        code: 'PASSWORD_CHANGE_REQUIRED',
        message: 'Change your password before continuing.'
      })
      return
    }

    const roleDoc = await getRoleAuthorizationData(storedRole)
    if (!roleDoc || roleDoc.status !== 'active') {
      res.status(403).json({
        success: false,
        code: 'ACCOUNT_ACCESS_REVOKED',
        message: "You don't have permission to access this site. Contact Human Resources or an administrator."
      })
      return
    }
    req.permissions = normalizeRolePermissions(
      roleDoc.permissions,
      userRole
    )

    next()
  } catch (error) {
    next(error)
  }
}

export const verifyUser = verifyUserMiddleware
export default verifyUserMiddleware
