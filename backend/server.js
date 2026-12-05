const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

const { initDb, dbPath } = require('./db');


const uploadsDir = path.join(__dirname, 'uploads');
if(!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir);
}

const app = express();
app.use(cors({
    origin: ["https://creative-pithivier-776097.netlify.app", "http://localhost:3000"],
    credentials: true,
}));
app.use(express.json());

const authRoutes = require("./routes/authRoutes");
const resumeRoutes = require("./routes/resumeRoutes");

app.use("/api/auth", authRoutes);
app.use("/api/resume", resumeRoutes);

app.get("/", (req, res) => {
    res.json({ message: "ResumeIQ backend is running!"});
});

try {
    initDb();
    console.log(`SQLite connected successfully (${dbPath})`);
    app.listen(process.env.PORT || 5000, () => {
        console.log(`Server is running on port ${process.env.PORT || 5000}`);
    });
} catch (error) {
    console.log("SQLite initialization failed:", error.message);
    process.exit(1);
}