const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const Order = sequelize.define(
  "Order",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false },
    totalAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    address: { type: DataTypes.TEXT, allowNull: false },
    firstName: { type: DataTypes.TEXT, allowNull: true },
    lastName: { type: DataTypes.TEXT, allowNull: false },
    mobileNumber: { type: DataTypes.BIGINT, allowNull: false },
    emailAddress: { type: DataTypes.STRING, allowNull: false },
    fullAddress: { type: DataTypes.TEXT, allowNull: false },
    townOrCity: { type: DataTypes.STRING, allowNull: false },
    country: { type: DataTypes.STRING, allowNull: false },
    state: { type: DataTypes.STRING, allowNull: false },
    pinCode: { type: DataTypes.INTEGER, allowNull: false },
    razorpayOrderId: { type: DataTypes.STRING, allowNull: true, unique: true },
    razorpayPaymentId: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true,
    },
    //created on 12-06
    shipmentId: { type: DataTypes.STRING, allowNull: true },
    awbCode: { type: DataTypes.STRING, allowNull: true },
    courierName: { type: DataTypes.STRING, allowNull: true },
    shipmentStatus: { type: DataTypes.STRING, defaultValue: "not created" },
    status: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "pending", // default when order is created
    },
  },
  {
    tableName: "orders",
    timestamps: true,
  }
);

Order.associate = (models) => {
  Order.belongsTo(models.User, { foreignKey: "userId", as: "user" });
  Order.hasMany(models.OrderItem, { foreignKey: "orderId", as: "orderItems" });
  Order.belongsToMany(models.Product, {
    through: models.OrderItem,
    as: "products",
    foreignKey: "orderId",
    otherKey: "productId",
  });
};

module.exports = Order;
