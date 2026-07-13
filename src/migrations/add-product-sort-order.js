/**
 * One-time migration: adds sortOrder column and backfills from createdAt.
 * Run from project root: node src/migrations/add-product-sort-order.js
 */
require("../config/env");
const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

async function migrate() {
  const queryInterface = sequelize.getQueryInterface();

  try {
    const table = await queryInterface.describeTable("products");

    if (!table.sortOrder) {
      await queryInterface.addColumn("products", "sortOrder", {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      });
      console.log("Added sortOrder column.");

      await sequelize.query(`
        UPDATE products p
        INNER JOIN (
          SELECT id, (@row := @row + 1) AS rn
          FROM products, (SELECT @row := 0) r
          ORDER BY createdAt ASC
        ) ranked ON p.id = ranked.id
        SET p.sortOrder = ranked.rn
      `);
      console.log("Backfilled sortOrder for existing products.");
    } else {
      console.log("sortOrder column already exists — skipping.");
    }
  } catch (error) {
    console.error("Migration failed:", error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

migrate();
