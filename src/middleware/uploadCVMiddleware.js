// src/middlewares/uploadCVMiddleware.js
const multer = require("multer");
const path = require("path");

const storage = multer.diskStorage({
  destination: "./uploads/cv/",
  filename: function (req, file, cb) {
    cb(
      null,
      file.fieldname + "-" + Date.now() + path.extname(file.originalname)
    );
  },
});

function checkFileType(file, cb) {
  const filetypes = /pdf|doc|docx/;
  const extname = filetypes.test(
    path.extname(file.originalname).toLowerCase().slice(1)
  );
  const mimetype = filetypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb("Error: upload in doc or pdf format");
  }
}

const uploadCV = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, 
  fileFilter: function (req, file, cb) {
    checkFileType(file, cb);
  },
}).single("uploadCV");

module.exports = uploadCV;
