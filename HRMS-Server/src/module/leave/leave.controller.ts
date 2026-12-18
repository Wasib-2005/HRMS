import type { Request, Response, NextFunction } from 'express';
import { leaveService } from './leave.service.js';

export const leaveController = {
  /**
   * Get employee's leave balance
   */
  async getBalances(req: Request, res: Response, next: NextFunction) {
    try {
      const email = req.userEmail;
      if (!email) {
        return res.status(401).json({ success: false, message: 'Authentication required.' });
      }
      const balance = await leaveService.getBalances(email);

      res.status(200).json({
        success: true,
        message: 'Leave balances retrieved successfully.',
        data: balance,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Apply for leave
   */
  async applyLeave(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        leaveType,
        startDate,
        endDate,
        durationType,
        reason,
        attachmentName,
        attachmentUrl,
        handoverPeer,
        emergencyContact,
      } = req.body;

      if (!req.userId) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }
      if (!leaveType || !startDate || !endDate || !reason) {
        return res.status(400).json({
          success: false,
          message: 'Missing required leave request fields.',
        });
      }

      const result = await leaveService.createRequest({
        leaveType,
        startDate,
        endDate,
        durationType: durationType || 'Full Day',
        reason,
        attachmentName,
        attachmentUrl,
        handoverPeer,
        emergencyContact,
      }, req.userId);

      res.status(201).json({
        success: true,
        message: 'Leave request submitted successfully and queued for approval.',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Get the authenticated employee's assigned weekly off day
   */
  async getWorkSchedule(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      const schedule = await leaveService.getWorkSchedule(req.userId);
      res.status(200).json({ success: true, data: schedule });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Get employee's submitted requests history
   */
  async getMyRequests(req: Request, res: Response, next: NextFunction) {
    try {
      const email = req.userEmail;
      if (!email) {
        return res.status(401).json({ success: false, message: 'Authentication required.' });
      }
      const requests = await leaveService.getMyRequests(email);

      res.status(200).json({
        success: true,
        message: 'Leave requests history retrieved.',
        data: requests,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Get all organization leave requests (for HR review queue)
   */
  async getAllRequests(req: Request, res: Response, next: NextFunction) {
    try {
      if (!['Admin', 'HR'].includes(req.userRole || '')) {
        return res.status(403).json({ success: false, message: 'Forbidden.' });
      }
      const requests = await leaveService.getAllRequests();

      res.status(200).json({
        success: true,
        message: 'All leave requests retrieved.',
        data: requests,
      });
    } catch (error) {
      next(error);
    }
  },
};

export default leaveController;
