const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const NewsImage = sequelize.define("NewsImage", {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  imageUrl: { type: DataTypes.STRING, allowNull: false },
});

module.exports = NewsImage;
