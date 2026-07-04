// src/middlewares/upload.js
const multer = require("multer");
const path = require("path");
const fs = require("fs");

// destination inside src: /var/www/prrahi-backend/src/uploads/images
const imagesDir = path.join(__dirname, '..', 'uploads', 'images');

// ensure directory exists
fs.mkdirSync(imagesDir, { recursive: true });

// Set storage engine
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, imagesDir);
  },
  filename: function (req, file, cb) {
    const uniqueName = `${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

function checkFileType(file, cb) {
  const filetypes = /jpeg|jpg|webp|png|gif/;
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = filetypes.test(file.mimetype);
  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error("Error: Images Only!"));
  }
}

const upload = multer({
  storage,
  // limits: { fileSize: 5 * 1024 * 1024 }, // optional
  fileFilter: function (req, file, cb) {
    checkFileType(file, cb);
  },
}).array("images", 10);

module.exports = upload;
