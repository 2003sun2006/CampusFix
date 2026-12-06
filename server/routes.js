
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { User, Report } = require("./models");

const router = express.Router();
const SECRET_KEY = process.env.JWT_SECRET;
// Verify Admin Authentication
function verifyAdmin(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(401).json({
            message: "Please login first"
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, SECRET_KEY);

        if (decoded.role !== "admin") {
            return res.status(403).json({
                message: "Admin access only"
            });
        }

        req.user = decoded;
        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
}

// Student Registration
router.post("/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Please fill all fields"
            });
        }

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(400).json({
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await User.create({
            name,
            email,
            password: hashedPassword,
            role: "student"
        });

        res.json({ message: "Registration successful!" });
    } catch (error) {
        res.status(500).json({
            message: "Registration failed"
        });
    }
});

// Student Login
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            { id: user._id.toString(), role: user.role },
            SECRET_KEY,
            { expiresIn: "2h" }
        );

        res.json({
            message: "Login successful!",
            token,
            user: {
                id: user._id,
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

        const report = await Report.create({
            user_id: user_id && mongoose.isValidObjectId(user_id)
                ? user_id
                : null,
            title,
            category,
            location,
            description
        });

        res.json({
            message: "Report submitted successfully!",
            report
        });
    } catch (error) {
        res.status(500).json({
            message: "Report submission failed"
        });
    }
});
// Admin View All Reports
router.get("/admin/reports", verifyAdmin, async (req, res) => {
    console.log("ADMIN REPORTS API CALLED");
    try {
        const reports = await Report.find()
            .sort({ createdAt: -1 })
            .lean();

        res.json(reports.map(report => ({
            ...report,
            id: report._id.toString(),
            created_at: report.createdAt
        })));
    } catch (error) {
        res.status(500).json({
            message: "Could not fetch reports"
        });
    }
});
// View All Reports
router.get("/reports", async (req, res) => {
    try {
        const reports = await Report.find()
            .sort({ createdAt: -1 })
            .lean();

        res.json(reports.map(report => ({
            ...report,
            id: report._id.toString(),
            created_at: report.createdAt
        })));
    } catch (error) {
        res.status(500).json({
            message: "Could not fetch reports"
        });
    }
});

// Update Report Status
router.put("/reports/:id", verifyAdmin, async (req, res) => {
    try {
        const { status } = req.body;
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid report ID"
            });
        }

        const report = await Report.findByIdAndUpdate(
            id,
            { status },
            { new: true, runValidators: true }
        );

        if (!report) {
            return res.status(404).json({
                message: "Report not found"
            });
        }

        res.json({ message: "Report status updated!" });
    } catch (error) {
        res.status(500).json({ message: "Update failed" });
    }
});

// Admin Login
router.post("/admin-login", async (req, res) => {
    try {
        const { email, password } = req.body;

        const admin = await User.findOne({
            email,
            role: "admin"
        });

        if (!admin || !(await bcrypt.compare(password, admin.password))) {
            return res.status(401).json({
                message: "Invalid admin credentials"
            });
        }

        const token = jwt.sign(
            { id: admin._id.toString(), role: admin.role },
            SECRET_KEY,
            { expiresIn: "2h" }
        );

        res.json({
            message: "Admin login successful!",
            token,
            user: {
                id: admin._id,
                name: admin.name,
                role: admin.role
            }
        });
    } catch (error) {
        res.status(500).json({
            message: "Admin login failed"
        });
    }
});
console.log("ADMIN REPORT ROUTE LOADED");

module.exports = router;
