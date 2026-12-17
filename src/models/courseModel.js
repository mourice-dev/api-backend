import { pool } from '../db.js';

export async function listCourses(userId) {
  const { rows } = await pool.query(`SELECT c.id, c.name, c.code, c.color, COUNT(t.id)::int AS task_count
    FROM courses c LEFT JOIN tasks t ON t.course_id = c.id AND t.completed = false
    WHERE c.user_id = $1 GROUP BY c.id ORDER BY c.created_at`, [userId]);
  return rows;
}

export async function createCourse(userId, { name, code, color = '#8b86e8' }) {
  const { rows } = await pool.query('INSERT INTO courses (user_id, name, code, color) VALUES ($1, $2, $3, $4) RETURNING *', [userId, name, code || null, color]);
  return rows[0];
}

export async function belongsToUser(userId, courseId) {
  const { rowCount } = await pool.query('SELECT 1 FROM courses WHERE id = $1 AND user_id = $2', [courseId, userId]);
  return rowCount > 0;
}
