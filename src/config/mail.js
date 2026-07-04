require("./env");

const nodemailer = require("nodemailer");

const DEFAULT_HOST = "smtpout.secureserver.net";

let transporter = null;
let transporterKey = null;

function buildTransportOptions(overrides = {}) {
  const host = overrides.host || process.env.ADMIN_EMAIL_HOST || DEFAULT_HOST;
  const port =
    overrides.port ?? parseInt(process.env.ADMIN_EMAIL_PORT || "465", 10);
  const secure =
    overrides.secure ??
    (port === 465 || (process.env.ADMIN_EMAIL_SECURE || "true") === "true");

  return {
    host,
    port,
    secure,
    requireTLS: port === 587,
    auth: {
      user: process.env.ADMIN_EMAIL,
      pass: process.env.ADMIN_EMAIL_PASS,
    },
    pool: true,
    maxConnections: 1,
    maxMessages: 20,
    connectionTimeout: 30000,
    greetingTimeout: 30000,
    socketTimeout: 60000,
    family: 4,
    tls: {
      rejectUnauthorized: process.env.MAIL_REJECT_UNAUTHORIZED === "true",
      minVersion: "TLSv1.2",
    },
  };
}

function getTransportKey(opts) {
  return `${opts.host}:${opts.port}:${opts.auth.user}`;
}

function resetTransporter() {
  if (transporter) {
    try {
      transporter.close();
    } catch (_) {
      /* ignore */
    }
  }
  transporter = null;
  transporterKey = null;
}

function getMailerTransporter(options = {}) {
  const user = process.env.ADMIN_EMAIL;
  const pass = process.env.ADMIN_EMAIL_PASS;

  if (!user || !pass) {
    return null;
  }

  const opts = buildTransportOptions(options);
  const key = getTransportKey(opts);

  if (transporter && transporterKey === key) {
    return transporter;
  }

  resetTransporter();
  transporter = nodemailer.createTransport(opts);
  transporterKey = key;
  return transporter;
}

function isRetryableMailError(err) {
  const code = err && err.code;
  const message = (err && err.message) || "";
  return (
    code === "ESOCKET" ||
    code === "ETIMEDOUT" ||
    code === "ECONNRESET" ||
    message.includes("ECONNRESET")
  );
}

async function sendMail(mailOptions) {
  const user = process.env.ADMIN_EMAIL;
  const pass = process.env.ADMIN_EMAIL_PASS;

  if (!user || !pass) {
    throw new Error(
      "Mailer not configured (ADMIN_EMAIL/ADMIN_EMAIL_PASS missing)."
    );
  }

  const payload = {
    ...mailOptions,
    from: mailOptions.from || user,
  };

  const attempts = [{}, { port: 587, secure: false }];
  let lastError;

  for (let i = 0; i < attempts.length; i++) {
    try {
      const t = getMailerTransporter(attempts[i]);
      return await t.sendMail(payload);
    } catch (err) {
      lastError = err;
      console.error(`Mail send attempt ${i + 1} failed:`, err.message || err);
      resetTransporter();
      if (!isRetryableMailError(err) || i === attempts.length - 1) {
        throw err;
      }
    }
  }

  throw lastError;
}

module.exports = {
  getMailerTransporter,
  sendMail,
  resetTransporter,
};
