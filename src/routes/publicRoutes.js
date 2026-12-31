const express = require('express');
const router = express.Router();
const publicController = require('../controllers/publicController');

router.get('/home-data', publicController.getHomeData);
router.get('/plans', publicController.getPlans);
router.get('/trainers', publicController.getTrainers);
router.get('/programs', publicController.getPrograms);
router.get('/coupons', publicController.getPublicCoupons);
router.post('/coupons/validate', publicController.checkCoupon);
router.post('/enquiries', publicController.submitEnquiry);
router.get('/settings', publicController.getSettings);

module.exports = router;
