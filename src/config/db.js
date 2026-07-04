// src/config/db.js
const { Sequelize } = require('sequelize');
require('./env');

// Validate required DB env variables and exit early with descriptive message
const requiredDbEnv = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD', 'DB_DIALECT'];
for (const v of requiredDbEnv) {
  if (!process.env[v]) {
    console.error(`[FATAL] Missing required env var: ${v}`);
    // exit with non-zero so PM2 logs the reason and doesn't attempt blank connections
    process.exit(1);
  }
}

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST || 'localhost',
    dialect: process.env.DB_DIALECT || 'mysql',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    logging: false, // set to console.log for verbose SQL
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
  }
);

// Function to test the database connection
async function testConnection() {
  try {
    await sequelize.authenticate();
    console.log('Database connection has been established successfully.');
  } catch (error) {
    console.error('Unable to connect to the database:', error);
    // don't exit here — let caller decide. But log enough to PM2.
  }
}

// Export the Sequelize instance and the test connection function
module.exports = { sequelize, testConnection };
