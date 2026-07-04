const express = require("express");
const router = express.Router();

const uploadCV = require("../middleware/uploadCVMiddleware");
const { submitCareerForm } = require("../controllers/careerController");

router.post("/career", uploadCV, submitCareerForm);

module.exports = router;
