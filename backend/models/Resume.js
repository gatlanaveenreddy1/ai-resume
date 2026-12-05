const { db } = require("../db");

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
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
    if (includeText) {
        mapped.resumeText = row.resume_text;
    }
    return mapped;
};

const create = ({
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
    const now = new Date().toISOString();
    const result = db
        .prepare(
            `INSERT INTO resumes (
                user_id, original_file_name, resume_text, ats_score,
                strengths, weaknesses, missing_skills, suggestions, matched_roles,
                created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
            Number(userId),
            originalFileName,
            resumeText,
            Number(atsScore) || 0,
            JSON.stringify(strengths),
            JSON.stringify(weaknesses),
            JSON.stringify(missingSkills),
            JSON.stringify(suggestions),
            JSON.stringify(matchedRoles),
            now,
            now
        );

    const row = db
        .prepare("SELECT * FROM resumes WHERE id = ?")
        .get(result.lastInsertRowid);
    return mapResumeRow(row, { includeText: true });
};

const findByUserId = (userId) => {
    const rows = db
        .prepare(
            `SELECT id, user_id, original_file_name, ats_score,
                    strengths, weaknesses, missing_skills, suggestions, matched_roles,
                    created_at, updated_at
             FROM resumes
             WHERE user_id = ?
             ORDER BY created_at DESC`
        )
        .all(Number(userId));

    return rows.map((row) => mapResumeRow(row, { includeText: false }));
};

const findOneByIdAndUserId = (id, userId) => {
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
        return null;
    }
    const row = db
        .prepare("SELECT * FROM resumes WHERE id = ? AND user_id = ?")
        .get(numericId, Number(userId));
    return mapResumeRow(row, { includeText: true });
};

module.exports = { create, findByUserId, findOneByIdAndUserId };
