const express = require('express');
const router = express.Router();
const {
  getAgents,
  createAgent,
  updateAgent,
  deleteAgent,
} = require('../controllers/agentController');
const { protect, authorize } = require('../middleware/auth');

// Apply protection & admin role validation to all agent directory routes
router.use(protect);
router.use(authorize('admin'));

router.route('/')
  .get(getAgents)
  .post(createAgent);

router.route('/:id')
  .put(updateAgent)
  .delete(deleteAgent);

module.exports = router;
