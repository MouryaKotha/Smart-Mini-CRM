const express = require('express');
const router = express.Router();
const { getOverview, getConversionStats } = require('../controllers/analyticsController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/overview', getOverview);
router.get('/conversion', getConversionStats);

module.exports = router;
