const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');
const memberController = require('../controllers/memberController');

router.use(requireAuth, requireRole('member'));

router.get('/dashboard', memberController.getDashboard);
router.put('/profile', memberController.updateProfile);
router.post('/avatar', uploadImage.single('image'), memberController.uploadAvatar);
router.put('/password', memberController.changePassword);
router.post('/checkout', memberController.checkoutMembership);

module.exports = router;
