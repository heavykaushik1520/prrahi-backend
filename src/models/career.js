// src/models/career.js

const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const Career = sequelize.define(
  "Career",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
    },
    name: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: true,
      },
    },
    currentDesignation: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: true,
      },
    },
    currentOrg: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: true,
      },
    },
    totalExp: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        notEmpty: true,
      },
    },

    categoryExp: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        notEmpty: true,
      },
    },

    whyShouldWeHireYou: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: true,
      },
    },

    uploadCV: {
      type: DataTypes.STRING,
      allowNull: false,
    },
  },
  {
    tableName: "career",
    timestamps: true,
  }
);

module.exports = Career;
