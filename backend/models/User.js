const { isPostgres, getSql, getSqliteDb, initDb } = require("../db");

const toIsoString = (val) => (val instanceof Date ? val.toISOString() : val);

const mapUserRow = (row) => {
    if (!row) return null;
    return {
        _id: row.id,
        id: row.id,
        name: row.name,
        email: row.email,
        password: row.password,
        createdAt: toIsoString(row.created_at),
        updatedAt: toIsoString(row.updated_at),
    };
};

const findByEmail = async (email) => {
    await initDb();
    const normalized = String(email).toLowerCase().trim();

    if (isPostgres()) {
        const sql = getSql();
        const rows = await sql`
            SELECT * FROM users WHERE LOWER(email) = LOWER(${normalized}) LIMIT 1
        `;
        return mapUserRow(rows[0]);
    }

    const db = getSqliteDb();
    const row = db.prepare("SELECT * FROM users WHERE email = ?").get(normalized);
    return mapUserRow(row);
};

const create = async ({ name, email, password }) => {
    await initDb();
    const now = new Date().toISOString();
    const normalizedEmail = String(email).toLowerCase().trim();
    const trimmedName = String(name).trim();

    if (isPostgres()) {
        const sql = getSql();
        const rows = await sql`
            INSERT INTO users (name, email, password, created_at, updated_at)
            VALUES (${trimmedName}, ${normalizedEmail}, ${password}, ${now}, ${now})
            RETURNING *
        `;
        return mapUserRow(rows[0]);
    }

    const db = getSqliteDb();
    const result = db
        .prepare(
            "INSERT INTO users (name, email, password, created_at, updated_at) VALUES (?, ?, ?, ?, ?)"
        )
        .run(trimmedName, normalizedEmail, password, now, now);

    const row = db
        .prepare("SELECT * FROM users WHERE id = ?")
        .get(result.lastInsertRowid);
    return mapUserRow(row);
};

module.exports = { findByEmail, create };
