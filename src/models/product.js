const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const Product = sequelize.define(
  "Product",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    // added on 9/10
    caption: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: {
        min: 0,
        isDecimal: true,
      },
    },

    //added on 9/10
    labelPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      validate: {
        min: 0,
        isDecimal: true,
      },
    },

    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    weight: {
      type: DataTypes.DECIMAL(8, 2),
      allowNull: true,
    },

    //added on 9/10
    size: {
      type: DataTypes.STRING,
      allowNull: true,
    },

    //added on 9/10
    burningTime: {
      type: DataTypes.STRING,
      allowNull: true,
    },

    //added on 9/10
    category: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    sortOrder: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
  },
  {
    tableName: "products",
    timestamps: true,
  }
);

Product.associate = (models) => {
  Product.hasMany(models.ProductImage, {
    foreignKey: "productId",
    as: "images",
    onDelete: "CASCADE",
  });
  Product.belongsToMany(models.Cart, {
    through: models.CartItem,
    as: "carts",
    foreignKey: "productId",
    otherKey: "cartId",
  });
  Product.belongsToMany(models.Order, {
    through: models.OrderItem,
    as: "orders",
    foreignKey: "productId",
    otherKey: "orderId",
  });
};

module.exports = Product;
