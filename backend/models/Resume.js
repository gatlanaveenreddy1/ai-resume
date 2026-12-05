const { isPostgres, getSql, getSqliteDb, initDb } = require("../db");

const toIsoString = (val) => (val instanceof Date ? val.toISOString() : val);

const parseArrayField = (value) => {
    if (Array.isArray(value)) return value;
    try {
        const parsed = JSON.parse(value || "[]");
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
};

const mapResumeRow = (row, { includeText = true } = {}) => {
    if (!row) return null;
    const mapped = {
        _id: row.id,
        id: row.id,
        userId: row.user_id,
        originalFileName: row.original_file_name,
        atsScore: row.ats_score,
        strengths: parseArrayField(row.strengths),
        weaknesses: parseArrayField(row.weaknesses),
        missingSkills: parseArrayField(row.missing_skills),
        suggestions: parseArrayField(row.suggestions),
        matchedRoles: parseArrayField(row.matched_roles),
        createdAt: toIsoString(row.created_at),
        updatedAt: toIsoString(row.updated_at),
    };
    if (includeText) {
        mapped.resumeText = row.resume_text;
    }
    return mapped;
};

const create = async ({
    userId,
    originalFileName,
    resumeText,
    atsScore = 0,
    strengths = [],
    weaknesses = [],
    missingSkills = [],
    suggestions = [],
    matchedRoles = [],
}) => {
    await initDb();
    const now = new Date().toISOString();
    const numericUserId = Number(userId);
    const numericScore = Number(atsScore) || 0;
    const strengthsJson = JSON.stringify(strengths);
    const weaknessesJson = JSON.stringify(weaknesses);
    const missingSkillsJson = JSON.stringify(missingSkills);
    const suggestionsJson = JSON.stringify(suggestions);
    const matchedRolesJson = JSON.stringify(matchedRoles);

    if (isPostgres()) {
        const sql = getSql();
        const rows = await sql`
            INSERT INTO resumes (
                user_id, original_file_name, resume_text, ats_score,
                strengths, weaknesses, missing_skills, suggestions, matched_roles,
                created_at, updated_at
            ) VALUES (
                ${numericUserId}, ${originalFileName}, ${resumeText}, ${numericScore},
                ${strengthsJson}, ${weaknessesJson}, ${missingSkillsJson}, ${suggestionsJson}, ${matchedRolesJson},
                ${now}, ${now}
            )
            RETURNING *
        `;
        return mapResumeRow(rows[0], { includeText: true });
    }

    const db = getSqliteDb();
    const result = db
        .prepare(
            `INSERT INTO resumes (
                user_id, original_file_name, resume_text, ats_score,
                strengths, weaknesses, missing_skills, suggestions, matched_roles,
                created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
            numericUserId,
            originalFileName,
            resumeText,
            numericScore,
            strengthsJson,
            weaknessesJson,
            missingSkillsJson,
            suggestionsJson,
            matchedRolesJson,
            now,
            now
        );

    const row = db
        .prepare("SELECT * FROM resumes WHERE id = ?")
        .get(result.lastInsertRowid);
    return mapResumeRow(row, { includeText: true });
};

const findByUserId = async (userId) => {
    await initDb();
    const numericUserId = Number(userId);

    if (isPostgres()) {
        const sql = getSql();
        const rows = await sql`
            SELECT id, user_id, original_file_name, ats_score,
                   strengths, weaknesses, missing_skills, suggestions, matched_roles,
                   created_at, updated_at
            FROM resumes
            WHERE user_id = ${numericUserId}
            ORDER BY created_at DESC
        `;
        return rows.map((row) => mapResumeRow(row, { includeText: false }));
    }

    const db = getSqliteDb();
    const rows = db
        .prepare(
            `SELECT id, user_id, original_file_name, ats_score,
                    strengths, weaknesses, missing_skills, suggestions, matched_roles,
                    created_at, updated_at
             FROM resumes
             WHERE user_id = ?
             ORDER BY created_at DESC`
        )
        .all(numericUserId);

    return rows.map((row) => mapResumeRow(row, { includeText: false }));
};

const findOneByIdAndUserId = async (id, userId) => {
    await initDb();
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
        return null;
    }
    const numericUserId = Number(userId);

    if (isPostgres()) {
        const sql = getSql();
        const rows = await sql`
            SELECT * FROM resumes
            WHERE id = ${numericId} AND user_id = ${numericUserId}
            LIMIT 1
        `;
        return mapResumeRow(rows[0], { includeText: true });
    }

    const db = getSqliteDb();
    const row = db
        .prepare("SELECT * FROM resumes WHERE id = ? AND user_id = ?")
        .get(numericId, numericUserId);
    return mapResumeRow(row, { includeText: true });
};

module.exports = { create, findByUserId, findOneByIdAndUserId };
