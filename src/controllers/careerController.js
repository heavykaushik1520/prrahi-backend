// src/controllers/careerController.js
const path = require("path");
const { sendMail } = require("../config/mail");

async function submitCareerForm(req, res) {
  try {
    const {
      name,
      currentDesignation,
      currentOrg,
      totalExp,
      categoryExp,
      whyShouldWeHireYou,
    } = req.body;

    const cvFile = req.file;

    if (!cvFile) {
      return res.status(400).json({
        success: false,
        message: "CV file is required.",
      });
    }

    const htmlBody = `
      <h2>New Career Application</h2>
      <p><strong>Name:</strong> ${name || ""}</p>
      <p><strong>Current Designation:</strong> ${currentDesignation || ""}</p>
      <p><strong>Current Organization:</strong> ${currentOrg || ""}</p>
      <p><strong>Total Experience:</strong> ${totalExp || ""} years</p>
      <p><strong>Category Experience:</strong> ${categoryExp || ""} years</p>
      <p><strong>Why should we hire you?</strong></p>
      <p>${(whyShouldWeHireYou || "").replace(/\n/g, "<br>")}</p>
      <p>CV is attached with this email.</p>
    `;

    const mailOptions = {
      from: `"Career"<${process.env.ADMIN_EMAIL}>`,
      to: process.env.ADMIN_EMAIL, 
      subject: `New Career Application from ${name || "Candidate"}`,
      html: htmlBody,
      attachments: [
        {
          filename: cvFile.originalname || path.basename(cvFile.path),
          path: cvFile.path,
        },
      ],
    };

    await sendMail(mailOptions);

    return res.status(200).json({
      success: true,
      message: "Application submitted successfully.",
    });
  } catch (err) {
    console.error("Error submitting career form:", err);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while submitting the application.",
    });
  }
}

module.exports = {
  submitCareerForm,
};
