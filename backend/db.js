const { DatabaseSync } = require("node:sqlite");
const path = require("path");

const dbPath = process.env.SQLITE_DB_PATH
    ? path.resolve(__dirname, process.env.SQLITE_DB_PATH)
    : path.join(__dirname, "resumeiq.db");

const db = new DatabaseSync(dbPath);

const initDb = () => {
    db.exec("PRAGMA foreign_keys = ON;");
    db.exec("PRAGMA journal_mode = WAL;");

    db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE COLLATE NOCASE,
            password TEXT NOT NULL,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS resumes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            original_file_name TEXT NOT NULL,
            resume_text TEXT NOT NULL,
            ats_score REAL NOT NULL DEFAULT 0,
            strengths TEXT NOT NULL DEFAULT '[]',
            weaknesses TEXT NOT NULL DEFAULT '[]',
            missing_skills TEXT NOT NULL DEFAULT '[]',
            suggestions TEXT NOT NULL DEFAULT '[]',
            matched_roles TEXT NOT NULL DEFAULT '[]',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
    `);
};

module.exports = { db, initDb, dbPath };
