const { db } = require("../db");

const mapUserRow = (row) => {
    if (!row) return null;
    return {
        _id: row.id,
        id: row.id,
        name: row.name,
        email: row.email,
        password: row.password,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
};

const findByEmail = (email) => {
    const normalized = String(email).toLowerCase().trim();
    const row = db.prepare("SELECT * FROM users WHERE email = ?").get(normalized);
    return mapUserRow(row);
};

const create = ({ name, email, password }) => {
    const now = new Date().toISOString();
    const normalizedEmail = String(email).toLowerCase().trim();
    const trimmedName = String(name).trim();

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
