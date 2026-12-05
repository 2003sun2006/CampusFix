
const mysql = require("mysql2/promise");
require("dotenv").config();

const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT,
    waitForConnections: true,
    connectionLimit: 10
});

module.exports = db;
db.getConnection()
    .then(connection => {
        console.log("CampusFix MySQL Connected Successfully!");
        connection.release();
    })
    .catch(error => {
        console.log("Database Connection Failed:", error.message);
    });