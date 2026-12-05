
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("./db");

const router = express.Router();

const SECRET_KEY = process.env.JWT_SECRET;

// Student Registration
router.post("/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        const hashedPassword = await bcrypt.hash(password, 10);

        await db.execute(
            "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
            [name, email, hashedPassword]
        );

        res.json({ message: "Registration successful!" });
    } catch (error) {
        res.status(400).json({ message: "Registration failed. Email may already exist." });
    }
});

// Student Login
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        const [users] = await db.execute(
            "SELECT * FROM users WHERE email = ?",
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        const user = users[0];
        const valid = await bcrypt.compare(password, user.password);

        if (!valid) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        const token = jwt.sign(
            { id: user.id, role: user.role },
            SECRET_KEY,
            { expiresIn: "2h" }
        );

        res.json({
            message: "Login successful!",
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        res.status(500).json({ message: "Login failed" });
    }
});

// Submit Report
router.post("/reports", async (req, res) => {
    try {
        const { user_id, title, category, location, description } = req.body;

        await db.execute(
            `INSERT INTO reports
            (user_id, title, category, location, description)
            VALUES (?, ?, ?, ?, ?)`,
            [user_id || null, title, category, location, description]
        );

        res.json({ message: "Report submitted successfully!" });
    } catch (error) {
        res.status(500).json({ message: "Report submission failed" });
    }
});

// View All Reports
router.get("/reports", async (req, res) => {
    try {
        const [reports] = await db.execute(
            "SELECT * FROM reports ORDER BY created_at DESC"
        );

        res.json(reports);
    } catch (error) {
        res.status(500).json({ message: "Could not fetch reports" });
    }
});

// Update Report Status
router.put("/reports/:id", async (req, res) => {
    try {
        const { status } = req.body;

        await db.execute(
            "UPDATE reports SET status = ? WHERE id = ?",
            [status, req.params.id]
        );

        res.json({ message: "Report status updated!" });
    } catch (error) {
        res.status(500).json({ message: "Update failed" });
    }
});
// Admin Login
router.post("/admin-login", async (req, res) => {
    try {
        const { email, password } = req.body;

        const [admins] = await db.execute(
            "SELECT * FROM users WHERE email = ? AND role = 'admin'",
            [email]
        );

        if (admins.length === 0) {
            return res.status(401).json({
                message: "Invalid admin credentials"
            });
        }

        const admin = admins[0];
        const valid = await bcrypt.compare(password, admin.password);

        if (!valid) {
            return res.status(401).json({
                message: "Invalid admin credentials"
            });
        }

        const token = jwt.sign(
            { id: admin.id, role: admin.role },
            SECRET_KEY,
            { expiresIn: "2h" }
        );

        res.json({
            message: "Admin login successful!",
            token,
            user: {
                id: admin.id,
                name: admin.name,
                role: admin.role
            }
        });

    } catch (error) {
        res.status(500).json({ message: "Admin login failed" });
    }
});

module.exports = router;
