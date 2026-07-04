// src/routes/cartRoutes.js

const express = require('express');
const router = express.Router();
const { isUser } = require('../middleware/userAuthMiddleware');
const {
  getMyCart,
  updateMyCart,
  deleteCartItem,
  clearMyCart,
} = require('../controllers/cartController');

const { 
  getGuestCart, 
  updateGuestCart, 
  mergeCartsOnLogin,
  deleteGuestCartItem,
} = require('../controllers/guestCartController');

// Routes for the logged-in user's cart
router.get('/cart', isUser, getMyCart);        
router.post('/cart', isUser, updateMyCart);    
router.delete('/cart/:productId', isUser, deleteCartItem); 
router.delete('/cart', isUser, clearMyCart);    

router.get('/guest-cart', getGuestCart);
router.post('/guest-cart', getGuestCart);
router.get('/guest-cart/:guestCartId', getGuestCart); 
router.post('/guest-cart/:guestCartId', updateGuestCart);
router.delete('/guest-cart/:guestCartId/item/:productId', deleteGuestCartItem);

router.post('/merge-carts', isUser, mergeCartsOnLogin);

module.exports = router;