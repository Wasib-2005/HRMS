import type { NextFunction, Request, Response } from 'express'
import { AuditLog } from '../module/auditLog/auditLog.model.js'

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

const EXCLUDED_PREFIXES = [
  '/api/settings',
  '/api/system-settings',
  '/api/auth',
  '/api/health',
  '/api/setup-admin'
]

export const auditLoggerMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!MUTATING_METHODS.has(req.method)) {
    return next()
  }

  const url = req.originalUrl.split('?')[0] || ''
  if (EXCLUDED_PREFIXES.some(prefix => url.startsWith(prefix))) {
    return next()
  }

  res.on('finish', () => {
    if (res.statusCode >= 400) return

    const segments = url.replace(/^\/api\/?/, '').split('/').filter(Boolean)
    const targetResource = segments[0] || 'unknown'
    const targetId = segments.length > 1 ? segments[1] : undefined

    AuditLog.create({
      actorId: req.userId || undefined,
      actorEmail: req.username || 'system',
      actorRole: req.userRole || 'Unknown',
      action: `${req.method} ${url}`,
      targetResource,
      targetId,
      details: {
        method: req.method,
        path: url,
        statusCode: res.statusCode
      },
      ipAddress: req.ip || req.socket?.remoteAddress || ''
    }).catch(() => {
      // Never block or crash requests on audit log write failure
    })
  })

  next()
}
