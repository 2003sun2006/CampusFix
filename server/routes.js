
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { User, Report } = require("./models");

const router = express.Router();
const SECRET_KEY = process.env.JWT_SECRET;

// Automatic priority
function calculatePriority(title, description, category) {
    const text = `${title} ${description} ${category}`.toLowerCase();

    const high = [
        "fire", "electric shock", "exposed wire",
        "short circuit", "gas leak", "emergency",
        "water flooding", "ceiling collapse"
    ];

    const medium = [
        "water leakage", "broken", "not working",
        "fan", "light", "toilet", "washroom",
        "drainage", "bus", "transport"
    ];

    if (high.some(word => text.includes(word))) return "High";
    if (medium.some(word => text.includes(word))) return "Medium";

    return "Low";
}

// Verify login token
function verifyToken(req, res, next) {
    if (!SECRET_KEY) {
        return res.status(500).json({
            message: "JWT_SECRET is not configured"
        });
    }

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Please login first"
        });
    }

    try {
        const token = authHeader.split(" ")[1];
        req.user = jwt.verify(token, SECRET_KEY);
        next();
    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
}

// Admin authentication
function verifyAdmin(req, res, next) {
    verifyToken(req, res, () => {
        if (req.user.role !== "admin") {
            return res.status(403).json({
                message: "Admin access only"
            });
        }
        next();
    });
}

// Student authentication
function verifyStudent(req, res, next) {
    verifyToken(req, res, () => {
        if (req.user.role !== "student") {
            return res.status(403).json({
                message: "Student access only"
            });
        }
        next();
    });
}

// Student registration
router.post("/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Please fill all fields"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (await User.findOne({ email: normalizedEmail })) {
            return res.status(400).json({
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await User.create({
            name,
            email: normalizedEmail,
            password: hashedPassword,
            role: "student"
        });

        res.json({
            message: "Registration successful!"
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Registration failed"
        });
    }
});

// Student login
router.post("/login", async (req, res) => {
    try {
        if (!SECRET_KEY) {
            return res.status(500).json({
                message: "JWT_SECRET is not configured"
            });
        }

        const { email, password } = req.body;

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            {
                id: user._id.toString(),
                role: user.role
            },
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
        console.error(error);
        res.status(500).json({
            message: "Login failed"
        });
    }
});

// CREATE: Student submits complaint
router.post("/reports", verifyStudent, async (req, res) => {
    try {
        const { title, category, location, description } = req.body;

        if (!title || !category || !location || !description) {
            return res.status(400).json({
                message: "Please fill all report fields"
            });
        }

        const priority = calculatePriority(
            title,
            description,
            category
        );

        const report = await Report.create({
            user_id: req.user.id,
            title,
            category,
            location,
            description,
            priority,
            status: "Created"
        });

        res.json({
            message: "Report submitted successfully!",
            report
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Report submission failed"
        });
    }
});

// READ: Admin views active complaints
router.get("/admin/reports", verifyAdmin, async (req, res) => {
    try {
        const reports = await Report.find({
            status: { $in: ["Created", "Assigned"] }
        }).sort({ createdAt: -1 }).lean();

        const priorityOrder = {
            High: 1,
            Medium: 2,
            Low: 3
        };

        reports.sort((a, b) =>
            (priorityOrder[a.priority] || 2) -
            (priorityOrder[b.priority] || 2)
        );

        res.json(reports.map(report => ({
            ...report,
            id: report._id.toString(),
            created_at: report.createdAt
        })));
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Could not fetch reports"
        });
    }
});

// READ: Students see their own complaints.
// Admins can see all complaints.
router.get("/reports", verifyToken, async (req, res) => {
    try {
        const filter = req.user.role === "admin"
            ? {}
            : { user_id: req.user.id };

        const reports = await Report.find(filter)
            .sort({ createdAt: -1 })
            .lean();

        res.json(reports.map(report => ({
            ...report,
            id: report._id.toString(),
            created_at: report.createdAt
        })));
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Could not fetch reports"
        });
    }
});

// UPDATE: Admin changes complaint status
router.put("/reports/:id", verifyAdmin, async (req, res) => {
    try {
        const { status } = req.body;
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid report ID"
            });
        }

        const allowedStatuses = [
            "Created",
            "Assigned",
            "Fixed",
            "Invalid"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid status value"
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

        res.json({
            message: "Report status updated!",
            report
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Update failed"
        });
    }
});

// DELETE: Admin deletes a complaint
router.delete("/reports/:id", verifyAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid report ID"
            });
        }

        const report = await Report.findByIdAndDelete(id);

        if (!report) {
            return res.status(404).json({
                message: "Report not found"
            });
        }

        res.json({
            message: "Complaint deleted successfully!"
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Delete failed"
        });
    }
});

// Admin login
router.post("/admin-login", async (req, res) => {
    try {
        if (!SECRET_KEY) {
            return res.status(500).json({
                message: "JWT_SECRET is not configured"
            });
        }

        const { email, password } = req.body;

        const admin = await User.findOne({
            email: email.trim().toLowerCase(),
            role: "admin"
        });

        if (!admin || !(await bcrypt.compare(password, admin.password))) {
            return res.status(401).json({
                message: "Invalid admin credentials"
            });
        }

        const token = jwt.sign(
            {
                id: admin._id.toString(),
                role: admin.role
            },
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
        console.error(error);
        res.status(500).json({
            message: "Admin login failed"
        });
    }
});

module.exports = router;
