const { sendMail } = require("../config/mail");

async function createContact(req, res) {
  try {
    const { name, phone, email, message } = req.body;

    const htmlBody = `
      <h2>Got New Message</h2>
      <p><strong>Name:</strong> ${name || ""}</p>
      <p><strong>Phone Number:</strong> ${phone || ""}</p>
      <p><strong>Email:</strong> ${email || ""}</p>
      <p><strong>Message:</strong> ${message || ""}</p>
    `;

    await sendMail({
      from: `"New Message"<${process.env.ADMIN_EMAIL}>`,
      to: process.env.ADMIN_EMAIL,
      subject: `New Message from ${name || "Customer"}`,
      html: htmlBody,
    });

    return res.status(200).json({
      success: true,
      message: "Form submitted successfully.",
    });
  } catch (err) {
    console.error("Error submitting contact message:", err);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while submitting the contact message.",
    });
  }
}

module.exports = {
  createContact,
};
