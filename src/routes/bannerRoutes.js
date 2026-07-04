const express = require('express');
const router = express.Router();
const { isAdmin } = require('../middleware/authMiddleware')
const {
    getBanner ,
    updateBanner,
    createBanner
} = require('../controllers/bannerController');

router.get('/banner',  getBanner);
router.put('/banner', isAdmin , updateBanner);
router.post('/banner', isAdmin , createBanner);
module.exports = router;
