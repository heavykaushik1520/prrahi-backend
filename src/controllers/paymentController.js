// src/controllers/paymentController.js
const fetch = require("node-fetch");
const Razorpay = require("razorpay");
const crypto = require("crypto");
const { Order, OrderItem, Product } = require("../models");
const generateInvoiceBuffer = require("../utils/generateInvoice");
const { getShiprocketToken } = require("../utils/getShiprocketToken");
const { sendMail } = require("../config/mail");

// ---- Helper: Env warnings ----
const warnIfMissing = (keys) => {
  for (const k of keys) {
    if (!process.env[k]) {
      console.warn(`[WARN] Missing env var: ${k}`);
    }
  }
};
warnIfMissing([
  "RAZORPAY_KEY_ID",
  "RAZORPAY_KEY_SECRET",
  "ADMIN_EMAIL",
  "ADMIN_EMAIL_PASS",
  "ADMIN_EMAIL_HOST",
]);

// ---- Lazy Razorpay instance factory ----
function getRazorpayInstance() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new Error(
      "Razorpay credentials missing. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in env."
    );
  }

  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
}

// ---- Helper: send email with graceful error handling ----
async function safeSendMail(mailOptions) {
  try {
    const info = await sendMail(mailOptions);
    return { success: true, info };
  } catch (err) {
    console.error("Mail send failed:", err.message || err);
    return { success: false, error: err.message || String(err) };
  }
}

// ---- createRazorpayOrder handler ----
async function createRazorpayOrder(req, res) {
  try {
    const userId = req.user && req.user.userId;
    const { orderId } = req.body;

    if (!userId) {
      return res
        .status(401)
        .json({ message: "Unauthorized: user not found in request." });
    }

    if (!orderId) {
      return res.status(400).json({ message: "Order ID not provided." });
    }

    const order = await Order.findOne({
      where: { id: orderId, userId: userId },
    });

    if (!order) {
      return res
        .status(404)
        .json({ message: "Order not found or does not belong to user." });
    }

    if (order.status !== "pending") {
      return res
        .status(400)
        .json({ message: "Order is not in a pending state for payment." });
    }

    // Create razorpay order
    const razorpay = getRazorpayInstance();

    const razorpayAmount = Math.round(parseFloat(order.totalAmount) * 100); // paise

    const options = {
      amount: razorpayAmount,
      currency: "INR",
      receipt: String(order.id),
      payment_capture: 1,
      notes: {
        internal_order_id: String(order.id),
      },
    };

    const razorpayOrder = await razorpay.orders.create(options);

    // Save razorpay order id on our order
    order.razorpayOrderId = razorpayOrder.id;
    await order.save();

    return res.status(200).json({
      message: "Razorpay order created successfully. Proceed to payment.",
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      key_id: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error(
      "Error creating Razorpay order:",
      error && error.message ? error.message : error
    );
    // If it's our thrown error from missing credentials, return 500 with clear message
    if (error && /Razorpay credentials missing/.test(error.message || "")) {
      return res.status(500).json({ message: error.message });
    }
    return res.status(500).json({
      message: "Failed to create Razorpay order.",
      error: error && error.message ? error.message : String(error),
    });
  }
}

async function verifyPayment(req, res) {
  try {
    const { razorpayPaymentId, razorpayOrderId, razorpaySignature, orderId } =
      req.body;

    if (
      !razorpayPaymentId ||
      !razorpayOrderId ||
      !razorpaySignature ||
      !orderId
    ) {
      return res
        .status(400)
        .json({ message: "Missing payment verification details." });
    }

    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) {
      console.error("Missing RAZORPAY_KEY_SECRET for signature verification.");
      return res
        .status(500)
        .json({ message: "Payment verification not configured." });
    }

    const generatedSignature = crypto
      .createHmac("sha256", secret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest("hex");

    if (generatedSignature !== razorpaySignature) {
      return res.status(400).json({ message: "Payment verification failed." });
    }

    // Fetch order with items and products
    const order = await Order.findByPk(orderId, {
      include: [
        {
          model: OrderItem,
          as: "orderItems",
          include: [{ model: Product, as: "product" }],
        },
      ],
    });

    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    // If already paid, do not resend emails
    if (order.status === "paid") {
      return res
        .status(200)
        .json({ message: "Payment already verified for this order." });
    }

    // Mark paid
    order.status = "paid";
    order.razorpayPaymentId = razorpayPaymentId;
    await order.save();

    let invoiceBuffer = null;

    try {
      invoiceBuffer = await generateInvoiceBuffer(order);
    } catch (err) {
      console.error("Failed to generate invoice PDF:", err.message || err);
    }

    // Prepare item lines
    const items = Array.isArray(order.orderItems) ? order.orderItems : [];
    const contactNumber = "+91 99540 22020";

    // Customer email body (friendly)
    const customerLines = [
      `Hello ${order.firstName || ""} ${order.lastName || ""},`,
      "",
      `Thank you — we have received your payment for Order #${order.id}.`,
      `Payment ID: ${razorpayPaymentId}`,
      `Amount Paid: ₹${order.totalAmount}`,
      "",
      "Items purchased:",
    ];

    if (items.length) {
      for (const it of items) {
        const prod = it.product || {};
        const name = prod.name || `Product ${it.productId || ""}`;
        const qty = it.quantity || 1;
        const price =
          it.priceAtPurchase != null ? parseFloat(it.priceAtPurchase) : 0;
        customerLines.push(`- ${name} x${qty} @ ₹${price}`);
      }
    } else {
      customerLines.push("- (no item details available)");
    }

    customerLines.push("");
    customerLines.push(
      `If you have any questions call us at ${contactNumber} or reply to this email.`
    );
    customerLines.push("");
    customerLines.push(`Regards,`);
    customerLines.push(process.env.SHOP_NAME || "Your Store Name");

    // Admin email body (detailed)
    const adminLines = [
      `New paid order: Order #${order.id}`,
      "",
      `Payment ID: ${razorpayPaymentId}`,
      `Amount Paid: ₹${order.totalAmount}`,
      "",
      "Items:",
    ];

    if (items.length) {
      for (const it of items) {
        const prod = it.product || {};
        const name = prod.name || `Product ${it.productId || ""}`;
        const qty = it.quantity || 1;
        const price =
          it.priceAtPurchase != null ? parseFloat(it.priceAtPurchase) : 0;
        adminLines.push(`- ${name} | Qty: ${qty} | Price: ₹${price}`);
      }
    } else {
      adminLines.push("- (no items)");
    }

    adminLines.push("");
    adminLines.push("Customer details:");
    adminLines.push(`Name: ${order.firstName || ""} ${order.lastName || ""}`);
    adminLines.push(`Email: ${order.emailAddress || "N/A"}`);
    adminLines.push(`Phone: ${order.mobileNumber || "N/A"}`);
    adminLines.push("");
    adminLines.push("Address:");
    adminLines.push(order.address || "");
    adminLines.push(order.fullAddress || "");
    adminLines.push(`${order.townOrCity || ""} - ${order.pinCode || ""}`);
    adminLines.push(`${order.state || ""}, ${order.country || ""}`);
    adminLines.push("");
    adminLines.push("Please process/ship this order.");

    // Send emails (best-effort)
    const customerEmail = (order.emailAddress || "").trim() || null;
    const adminEmail = (process.env.ADMIN_EMAIL || "").trim() || null;

    // Send customer email (if available)
    if (customerEmail) {
      const mailOptionsCustomer = {
        from: process.env.ADMIN_EMAIL || "no-reply@example.com",
        to: customerEmail,
        subject: `Payment received — Order #${order.id}`,
        text: customerLines.join("\n"),
      };
      try {
        const result = await safeSendMail(mailOptionsCustomer);
        if (!result.success) {
          console.warn("Customer email failed:", result.error);
        } else {
          console.log(
            "Customer email sent:",
            result.info && result.info.messageId
          );
        }
      } catch (err) {
        console.warn(
          "Customer email error (non-fatal):",
          err && err.message ? err.message : err
        );
      }
    }

    // Send admin email (always send if adminEmail exists)
    if (adminEmail) {
      const mailOptionsAdmin = {
        from: process.env.ADMIN_EMAIL || "no-reply@example.com",
        to: adminEmail,
        subject: `New paid order — Order #${order.id}`,
        text: adminLines.join("\n"),
      };

      if (invoiceBuffer) {
        mailOptionsAdmin.attachments = [
          {
            filename: `invoice-${order.id}.pdf`,
            content: invoiceBuffer,
          },
        ];
      }

      try {
        const result = await safeSendMail(mailOptionsAdmin);
        if (!result.success) {
          console.warn("Admin email failed:", result.error);
        } else {
          console.log(
            "Admin email sent:",
            result.info && result.info.messageId
          );
        }
      } catch (err) {
        console.warn(
          "Admin email error (non-fatal):",
          err && err.message ? err.message : err
        );
      }
    }

    return res
      .status(200)
      .json({ message: "Payment verified and order updated." });
  } catch (error) {
    console.error(
      "Error verifying payment:",
      error && error.message ? error.message : error
    );
    return res.status(500).json({
      message: "Error verifying payment.",
      error: error && error.message ? error.message : String(error),
    });
  }
}

// ---- createShiprocketOrder helper (unchanged logic but extra validation) ----
async function createShiprocketOrder(order) {
  try {
    if (!order || !order.id) {
      throw new Error("Invalid order object provided.");
    }

    const token = await getShiprocketToken();
    if (!token) throw new Error("Failed to obtain Shiprocket token.");

    // Fetch order items with associated products
    const orderItems = await OrderItem.findAll({
      where: { orderId: order.id },
      include: [{ model: Product, as: "product" }],
    });

    if (!orderItems || orderItems.length === 0) {
      throw new Error(`No items found for order ID: ${order.id}`);
    }

    const items = orderItems.map((item) => {
      if (!item.product) {
        throw new Error(`Product not found for order item ID: ${item.id}`);
      }

      return {
        name: item.product.name,
        sku: String(item.product.id),
        units: item.quantity,
        selling_price: parseFloat(item.priceAtPurchase),
      };
    });

    // Validate billing info (your fields)
    const requiredFields = [
      "firstName",
      "lastName",
      "fullAddress",
      "townOrCity",
      "pinCode",
      "state",
      "country",
      "emailAddress",
      "mobileNumber",
    ];
    for (const field of requiredFields) {
      if (!order[field]) throw new Error(`Missing required field: ${field}`);
    }

    const payload = {
      order_id: String(order.id),
      order_date: new Date().toISOString(),
      pickup_location: "PRIMARY",
      billing_customer_name: order.firstName,
      billing_last_name: order.lastName,
      billing_address: order.fullAddress,
      billing_city: order.townOrCity,
      billing_pincode: String(order.pinCode),
      billing_state: order.state,
      billing_country: order.country,
      billing_email: order.emailAddress,
      billing_phone: String(order.mobileNumber),
      shipping_is_billing: true,
      order_items: items,
      payment_method: "Prepaid",
      sub_total: parseFloat(order.totalAmount),
    };

    const response = await fetch(
      "https://apiv2.shiprocket.in/v1/external/orders/create/adhoc",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
        // node-fetch v2 uses `timeout` in options (ms). If using v3, handle with AbortController.
        timeout: 15000,
      }
    );

    const result = await response.json();

    if (!response.ok) {
      const errorMessage =
        result.message || result.error || "Unknown error from Shiprocket.";
      throw new Error(
        `Shiprocket API Error [${response.status}]: ${errorMessage}`
      );
    }

    if (!result.shipment_id) {
      throw new Error(
        `Shiprocket did not return a shipment_id. Response: ${JSON.stringify(
          result
        )}`
      );
    }

    // Save shipment details in your order
    await order.update({
      shipmentId: result.shipment_id,
      awbCode: result.awb || null,
      courierName: result.courier_name || null,
      shipmentStatus: "created",
    });

    return result;
  } catch (err) {
    console.error(
      "Error creating Shiprocket order:",
      err && err.message ? err.message : err
    );
    return {
      success: false,
      error: err && err.message ? err.message : String(err),
    };
  }
}

module.exports = {
  createRazorpayOrder,
  verifyPayment,
  createShiprocketOrder,
};
