import type { NextFunction, Request, Response } from 'express'
import { getReportsSummaryService } from './reports.service.js'

export const getReportsSummaryController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!['admin', 'hr'].includes(req.userRole || '')) {
      return res.status(403).json({
        success: false,
        message: 'Only admin or hr can access reports'
      })
    }
    const data = await getReportsSummaryService()
    res.status(200).json({ success: true, data })
  } catch (error) {
    next(error)
  }
}
