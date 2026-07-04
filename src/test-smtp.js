const { sendMail } = require("./config/mail");

async function test() {
  try {
    console.log("SMTP host:", process.env.ADMIN_EMAIL_HOST);
    console.log("SMTP user:", process.env.ADMIN_EMAIL);

    const info = await sendMail({
      from: process.env.ADMIN_EMAIL,
      to: process.env.RECEIVER_EMAIL || process.env.ADMIN_EMAIL,
      subject: "SMTP test — PrRahi",
      text: "Test message from test-smtp.js",
    });
    console.log("sendMail ok:", info.response);
  } catch (err) {
    console.error("SMTP test error:", err);
    process.exitCode = 1;
  }
}

test();
