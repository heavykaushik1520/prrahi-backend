// src/routes/productRoutes.js

const express = require('express');
const router = express.Router();
const { isAdmin } = require('../middleware/authMiddleware'); // Import isAdmin middleware
const {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  searchProductsByName,
  reorderProducts,
} = require('../controllers/productController');

// Public routes
router.get('/products', getAllProducts);
router.get('/products/search', searchProductsByName);
router.get('/products/:id', getProductById);


// Admin-only routes
router.post('/products' ,createProduct);
router.put('/products/reorder', isAdmin, reorderProducts);
router.put('/products/:id', isAdmin, updateProduct);
router.delete('/products/:id', isAdmin, deleteProduct);

module.exports = router;