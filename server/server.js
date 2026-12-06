
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");
const connectDB = require("./db");
const routes = require("./routes");

const app = express();
app.use(cors());

app.use(express.json());

app.use("/api", routes);

app.use(express.static(path.join(__dirname, "..")));

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "..", "index.html"));
});

app.get("/api/test", (req, res) => {
    res.json({ message: "CampusFix API is working!" });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    await connectDB();

    app.listen(PORT, "0.0.0.0", () => {
        console.log(`CampusFix running on port ${PORT}`);
    });
};

startServer();
