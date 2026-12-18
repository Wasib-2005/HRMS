import { Router } from 'express';
import { payrollController } from './payroll.controller.js';
import { verifyUser } from '../../middlewares/verifyUser.middleware.js';

const router = Router();

router.get('/my-payslips', verifyUser, payrollController.getMyPayslips);
router.get('/period/:periodKey', verifyUser, payrollController.getPayslipByPeriod);
router.post('/inquiry', verifyUser, payrollController.submitInquiry);
router.get('/admin/all', verifyUser, payrollController.getAllPayroll);

export const payrollRoutes = router;
export default router;
