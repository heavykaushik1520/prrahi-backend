const { Op, fn, col, literal } = require("sequelize");
const { Product, Order, User } = require("../models");

async function getDashboardStats(req, res) {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const [productsCount, ordersCount, usersCount, revenueTotalRow, revenueTodayRow] = await Promise.all([
      Product.count(),
      Order.count({ where: { status: 'paid' } }),
      User.count(),
      Order.findOne({
        where: { status: 'paid' },
        attributes: [[fn("COALESCE", fn("SUM", col("totalAmount")), 0), "totalRevenue"]],
      }),
      Order.findOne({
        where: { createdAt: { [Op.gte]: startOfToday }, status: 'paid' },
        attributes: [[fn("COALESCE", fn("SUM", col("totalAmount")), 0), "todayRevenue"]],
      }),
    ]);

    const totalRevenue = revenueTotalRow?.get("totalRevenue") || 0;
    const todayRevenue = revenueTodayRow?.get("todayRevenue") || 0;

    return res.status(200).json({
      productsCount,
      ordersCount,
      usersCount,
      totalRevenue: Number(totalRevenue),
      todayRevenue: Number(todayRevenue),
    });
  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
    return res.status(500).json({ message: "Failed to fetch stats", error: error.message });
  }
}

module.exports = { getDashboardStats };


