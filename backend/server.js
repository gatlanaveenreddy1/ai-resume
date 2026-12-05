const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

const { isPostgres, getSqliteDbPath, initDb } = require('./db');

const allowedOrigins = [
    "https://creative-pithivier-776097.netlify.app",
    "http://localhost:3000",
    ...(process.env.FRONTEND_URL
        ? process.env.FRONTEND_URL.split(",").map((url) => url.trim()).filter(Boolean)
        : []),
];

const app = express();
app.use(cors({
    origin: allowedOrigins,
    credentials: true,
}));
app.use(express.json());

const authRoutes = require("./routes/authRoutes");
const resumeRoutes = require("./routes/resumeRoutes");

app.use("/api/auth", authRoutes);
app.use("/api/resume", resumeRoutes);

app.get("/", (req, res) => {
    res.json({ message: "ResumeIQ backend is running!" });
});

app.get("/api", (req, res) => {
    res.json({ message: "ResumeIQ backend is running!" });
});

if (!process.env.VERCEL) {
    initDb()
        .then(() => {
            const dbLabel = isPostgres()
                ? "Neon Postgres"
                : `SQLite (${getSqliteDbPath()})`;
            console.log(`Database connected successfully: ${dbLabel}`);
            app.listen(process.env.PORT || 5000, () => {
                console.log(`Server is running on port ${process.env.PORT || 5000}`);
            });
        })
        .catch((error) => {
            console.error("Database initialization failed:", error.message);
            process.exit(1);
        });
}

module.exports = app;
