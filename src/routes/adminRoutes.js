const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');
const admin = require('../controllers/adminController');

router.use(requireAuth, requireRole('admin'));

// File Upload (Trainer Photos, Program Images)
router.post('/upload', uploadImage.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Please select an image file.' });
  }
  return res.status(201).json({ url: `/uploads/${req.file.filename}`, filename: req.file.filename });
});

// Dashboard & Reports
router.get('/overview', admin.getOverview);
router.get('/reports', admin.getReports);

// Members
router.get('/members', admin.listMembers);
router.get('/members/:id', admin.getMemberDetail);
router.post('/members', admin.createMember);
router.put('/members/:id', admin.updateMember);
router.delete('/members/:id', admin.deleteMember);
router.patch('/members/:id/status', admin.toggleMemberStatus);
router.post('/members/:id/extend', admin.extendMembership);
router.post('/members/:id/assign-trainer', admin.assignTrainer);

// Plans
router.get('/plans', admin.listPlans);
router.post('/plans', admin.createPlan);
router.put('/plans/:id', admin.updatePlan);
router.delete('/plans/:id', admin.deletePlan);
router.patch('/plans/:id/toggle', admin.togglePlan);

// Payments
router.get('/payments', admin.listPayments);
router.post('/payments', admin.createPayment);
router.patch('/payments/:id/status', admin.updatePaymentStatus);

// Coupons
router.get('/coupons', admin.listCoupons);
router.post('/coupons', admin.createCoupon);
router.put('/coupons/:id', admin.updateCoupon);
router.delete('/coupons/:id', admin.deleteCoupon);
router.patch('/coupons/:id/toggle', admin.toggleCoupon);

// Trainers
router.get('/trainers', admin.listTrainers);
router.post('/trainers', admin.createTrainer);
router.put('/trainers/:id', admin.updateTrainer);
router.delete('/trainers/:id', admin.deleteTrainer);

// Workout Programs
router.get('/programs', admin.listPrograms);
router.post('/programs', admin.createProgram);
router.put('/programs/:id', admin.updateProgram);
router.delete('/programs/:id', admin.deleteProgram);

// Attendance & Missed Gym Alerts
router.get('/attendance', admin.listAttendance);
router.get('/attendance/report', admin.getAttendanceReport);
router.post('/attendance/check-in', admin.checkInMember);
router.patch('/attendance/:id/check-out', admin.checkOutMember);
router.delete('/attendance/:id', admin.deleteAttendance);
router.get('/missed-gym', admin.getMissedGym);
router.post('/missed-gym/send-alerts', admin.sendMissedGymAlerts);
router.post('/missed-gym/send/:memberId', admin.sendSingleMissedGymAlert);

// Enquiries
router.get('/enquiries', admin.listEnquiries);
router.patch('/enquiries/:id', admin.updateEnquiry);
router.delete('/enquiries/:id', admin.deleteEnquiry);

// Website Settings
router.get('/settings', admin.getSettings);
router.put('/settings', admin.updateSettings);

module.exports = router;
