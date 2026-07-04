const express = require('express');
const router = express.Router();
const { getDashboardStats } = require('../controllers/adminDashboardController');
const { isAdmin } = require('../middleware/authMiddleware');

router.get('/dashboard/stats', isAdmin, getDashboardStats);

module.exports = router;


