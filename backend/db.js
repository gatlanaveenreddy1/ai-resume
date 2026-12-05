const os = require("os");
const path = require("path");

const getPostgresUrl = () => process.env.DATABASE_URL || process.env.POSTGRES_URL || "";

let pgSql = null;
let sqliteDb = null;
let initPromise = null;

const isPostgres = () => Boolean(getPostgresUrl());

const getSql = () => {
    const url = getPostgresUrl();
    if (!url) return null;
    if (!pgSql) {
        const { neon } = require("@neondatabase/serverless");
        pgSql = neon(url);
    }
    return pgSql;
};

const getSqliteDbPath = () => {
    if (process.env.SQLITE_DB_PATH) {
        return path.resolve(process.env.VERCEL ? os.tmpdir() : __dirname, process.env.SQLITE_DB_PATH);
    }
    return process.env.VERCEL
        ? path.join(os.tmpdir(), "resumeiq.db")
        : path.join(__dirname, "resumeiq.db");
};

const getSqliteDb = () => {
    if (!sqliteDb) {
        const { DatabaseSync } = require("node:sqlite");
        sqliteDb = new DatabaseSync(getSqliteDbPath());
    }
    return sqliteDb;
};

const initDb = async () => {
    if (initPromise) return initPromise;

    initPromise = (async () => {
        if (isPostgres()) {
            const sql = getSql();
            await sql`
                CREATE TABLE IF NOT EXISTS users (
                    id SERIAL PRIMARY KEY,
                    name TEXT NOT NULL,
                    email TEXT NOT NULL UNIQUE,
                    password TEXT NOT NULL,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                )
            `;
            await sql`
                CREATE TABLE IF NOT EXISTS resumes (
                    id SERIAL PRIMARY KEY,
                    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    original_file_name TEXT NOT NULL,
                    resume_text TEXT NOT NULL,
                    ats_score DOUBLE PRECISION NOT NULL DEFAULT 0,
                    strengths TEXT NOT NULL DEFAULT '[]',
                    weaknesses TEXT NOT NULL DEFAULT '[]',
                    missing_skills TEXT NOT NULL DEFAULT '[]',
                    suggestions TEXT NOT NULL DEFAULT '[]',
                    matched_roles TEXT NOT NULL DEFAULT '[]',
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                )
            `;
            return;
        }

        const db = getSqliteDb();
        db.exec("PRAGMA foreign_keys = ON;");
        try {
            db.exec("PRAGMA journal_mode = WAL;");
        } catch {
            // Ignore WAL mode error on restricted filesystems
        }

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
    })().catch((err) => {
        initPromise = null;
        throw err;
    });

    return initPromise;
};

module.exports = {
    isPostgres,
    getSql,
    getSqliteDb,
    getSqliteDbPath,
    initDb,
};
