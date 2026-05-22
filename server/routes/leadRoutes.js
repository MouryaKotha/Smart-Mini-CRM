const express = require('express');
const router = express.Router();
const {
  getLeads,
  createLead,
  getLeadById,
  updateLead,
  deleteLead,
  addNote,
  importCSV,
  exportCSV,
} = require('../controllers/leadController');
const { protect, authorize } = require('../middleware/auth');

// Apply protect middleware to all routes
router.use(protect);

// Routes
router.route('/')
  .get(getLeads)
  .post(authorize('admin'), createLead);

router.route('/import-csv')
  .post(authorize('admin'), importCSV);

router.route('/export-csv')
  .get(authorize('admin'), exportCSV);

router.route('/:id')
  .get(getLeadById)
  .put(updateLead)
  .delete(authorize('admin'), deleteLead);

router.route('/:id/notes')
  .post(addNote);

module.exports = router;
