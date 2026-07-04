const express = require("express");
const router = express.Router();
const { isAdmin } = require("../middleware/authMiddleware");

const {
  uploadSingleImage,
  getImages,
  getImageById,
  deleteImage,
} = require("../controllers/newsController");

router.get("/", getImages);
router.get("/:id", isAdmin, getImageById);
router.post("/", isAdmin, uploadSingleImage);
router.delete("/:id", isAdmin, deleteImage);

module.exports = router;
