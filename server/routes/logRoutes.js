const express = require('express');
const router = express.Router();
const { getActivityLogs } = require('../controllers/logController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.use(authorize('admin'));

router.get('/', getActivityLogs);

module.exports = router;
