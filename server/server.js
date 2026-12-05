require("dotenv").config();

const express = require("express");
const path = require("path");
const db = require("./db");
const routes = require("./routes");

const app = express();

app.use(express.json());

app.use("/api", routes);

app.use(express.static(path.join(__dirname, "..")));

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "..", "index.html"));
});

app.get("/api/test", (req, res) => {
    res.json({ message: "CampusFix API is working!" });
});

const PORT = 5000;

app.listen(PORT, () => {
    console.log(`CampusFix running at http://localhost:${PORT}`);
});