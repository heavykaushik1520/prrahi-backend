// src/routes/contactRoutes.js

const express = require('express');
const router = express.Router();
const { isAdmin } = require('../middleware/authMiddleware');
const {
  createContact,
 
} = require('../controllers/contactController');

// Public route (Create)
router.post('/contact', createContact);

module.exports = router;
