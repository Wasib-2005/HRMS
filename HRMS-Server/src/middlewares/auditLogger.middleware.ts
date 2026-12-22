import type { NextFunction, Request, Response } from 'express'
import { AuditLog } from '../modules/auditLog/auditLog.model.js'
import User from '../modules/auth/user.model.js'
import { logger } from '../utils/logger.js'

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

const EXCLUDED_PREFIXES = ['/api/auth', '/api/health']

const getString = (value: unknown) =>
  typeof value === 'string' && value.length <= 100 ? value : undefined

const getAssignmentDetails = (
  method: string,
  segments: string[],
  body: Record<string, unknown> | undefined
) => {
  if (!body) return undefined

  if (segments[0] === 'assets' && segments[1] === 'assign' && method === 'POST') {
    return {
      type: 'asset',
      itemId: getString(body.asset),
      employeeId: getString(body.user)
    }
  }

  if (
    segments[0] === 'department-assign' &&
    segments[1] === 'transfer' &&
    method === 'POST'
  ) {
    return {
      type: 'department',
      employeeId: getString(body.userId) || getString(body.user),
      fromId: getString(body.fromDeptId),
      toId: getString(body.toDeptId) || getString(body.newDeptId)
    }
  }

  if (segments[0] === 'department-assign' && method === 'POST') {
    return {
      type: 'department',
      itemId: getString(body.dept_id),
      employeeId: getString(body.userId) || getString(body.user)
    }
  }

  if (
    segments[0] === 'employees' &&
    /^[a-f\d]{24}$/i.test(segments[1] || '') &&
    ['PUT', 'PATCH'].includes(method)
  ) {
    if (getString(body.shiftId)) {
      return {
        type: 'shift',
        itemId: getString(body.shiftId),
        employeeId: segments[1]
      }
    }

    if (getString(body.role)) {
      return {
        type: 'role',
        itemId: getString(body.role),
        employeeId: segments[1]
      }
    }
  }

  return undefined
}

export const auditLoggerMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!MUTATING_METHODS.has(req.method)) {
    return next()
  }

  const url = req.originalUrl.split('?')[0] || ''
  if (
    EXCLUDED_PREFIXES.some(
      prefix => url === prefix || url.startsWith(`${prefix}/`)
    )
  ) {
    return next()
  }

  res.on('finish', () => {
    const denied = res.statusCode === 401 || res.statusCode === 403
    if (res.statusCode >= 400 && !denied) return

    const segments = url.replace(/^\/api\/?/, '').split('/').filter(Boolean)
    const targetResource = segments[0] || 'unknown'
    const targetId = segments.length > 1 ? segments[1] : undefined
    const assignment = denied
      ? undefined
      : getAssignmentDetails(req.method, segments, req.body)

    AuditLog.create({
      actorId: req.userId || undefined,
      actorEmail: req.userEmail || 'unknown',
      actorRole: req.userRole || 'Unknown',
      action: denied
        ? `DENIED ${req.method} ${url}`
        : `${req.method} ${url}`,
      targetResource,
      targetId,
      details: {
        method: req.method,
        path: url,
        statusCode: res.statusCode,
        outcome: denied ? 'denied' : 'success',
        ...(assignment ? { assignment } : {})
      },
      ipAddress: req.ip || req.socket.remoteAddress || ''
    }).catch(() => {
      logger.error({ message: 'Failed to record mutation audit event' })
    })
  })

  next()
}

export const authSignInAuditMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (req.method !== 'POST') return next()

  res.on('finish', () => {
    void (async () => {
      const submittedEmail = req.get('x-hrms-login-email')?.trim()
      const attemptedEmail =
        submittedEmail &&
        submittedEmail.length <= 254 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(submittedEmail)
          ? submittedEmail.toLowerCase()
          : undefined
      const user = attemptedEmail
        ? await User.findOne({ email: attemptedEmail })
            .select('email role')
            .lean<{ email: string; role?: string }>()
        : null
      const outcome = res.statusCode >= 200 && res.statusCode < 300
        ? 'SUCCESS'
        : 'FAILURE'

      await AuditLog.create({
        actorEmail: user?.email || attemptedEmail || 'unknown',
        actorRole: user?.role || 'Unknown',
        action: `SIGN_IN_${outcome}`,
        targetResource: 'auth',
        details: {
          statusCode: res.statusCode,
          outcome: outcome.toLowerCase()
        },
        ipAddress: req.ip || req.socket.remoteAddress || ''
      })
    })().catch(() => {
      logger.error({ message: 'Failed to record sign-in audit event' })
    })
  })

  next()
}
