
const mongoose = require("mongoose");

// Student and Admin Model
const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, default: "student" }
});

// Campus Report Model
const reportSchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },
    title: { type: String, required: true },
    category: { type: String, required: true },
    location: { type: String, required: true },
    description: { type: String, required: true },

    priority: {
        type: String,
        enum: ["High", "Medium", "Low"],
        default: "Medium"
    },

    status: {
        type: String,
        enum: ["Created", "Assigned", "Fixed", "Invalid"],
        default: "Created"
    }

}, { timestamps: true });

const User = mongoose.model("User", userSchema);
const Report = mongoose.model("Report", reportSchema);

module.exports = { User, Report };
