import { pool } from '../db.js';

export async function listTasks(userId, filters = {}) {
  const values = [userId];
  const conditions = ['t.user_id = $1'];
  if (filters.overdue) conditions.push('t.completed = FALSE AND t.due_date < CURRENT_DATE');
  for (const [field, clause] of [
    ['completed', 't.completed = ?'],
    ['priority', 't.priority = ?'],
    ['courseId', 't.course_id = ?'],
    ['dueAfter', 't.due_date >= ?'],
    ['dueBefore', 't.due_date <= ?'],
  ]) {
    if (filters[field] !== undefined) {
      values.push(filters[field]);
      conditions.push(clause.replace('?', `$${values.length}`));
    }
  }
  let pagination = '';
  if (filters.limit !== undefined) {
    values.push(filters.limit);
    const limitPlaceholder = `$${values.length}`;
    values.push(filters.offset);
    pagination = ` LIMIT ${limitPlaceholder} OFFSET $${values.length}`;
  }
  const { rows } = await pool.query(`SELECT t.id, t.title, t.description, t.due_date, t.priority, t.completed,
    t.course_id, c.name AS course_name, c.color AS course_color
    FROM tasks t LEFT JOIN courses c ON c.id = t.course_id
    WHERE ${conditions.join(' AND ')} ORDER BY t.completed ASC, t.due_date ASC NULLS LAST, t.id ASC${pagination}`, values);
  return rows;
}

export async function getTask(userId, taskId) {
  const { rows } = await pool.query(`SELECT t.id, t.title, t.description, t.due_date, t.priority, t.completed,
    t.course_id, c.name AS course_name, c.color AS course_color
    FROM tasks t LEFT JOIN courses c ON c.id = t.course_id
    WHERE t.id = $1 AND t.user_id = $2`, [taskId, userId]);
  return rows[0];
}

export async function createTask(userId, { title, description = '', dueDate, priority = 'medium', courseId }) {
  const { rows } = await pool.query(`INSERT INTO tasks (user_id, title, description, due_date, priority, course_id)
    VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`, [userId, title, description, dueDate || null, priority, courseId || null]);
  return rows[0];
}

export async function updateTask(userId, taskId, fields) {
  const { rows } = await pool.query(`UPDATE tasks SET
    title = COALESCE($3, title), description = COALESCE($4, description),
    due_date = CASE WHEN $9 THEN $5::date ELSE due_date END,
    priority = COALESCE($6, priority), completed = COALESCE($7, completed),
    course_id = CASE WHEN $10 THEN $8::int ELSE course_id END,
    updated_at = NOW() WHERE id = $1 AND user_id = $2 RETURNING *`,
  [taskId, userId, fields.title ?? null, fields.description ?? null, fields.dueDate ?? null,
    fields.priority ?? null, fields.completed ?? null, fields.courseId ?? null,
    fields.dueDate !== undefined, fields.courseId !== undefined]);
  return rows[0];
}

export async function deleteTask(userId, taskId) {
  const { rowCount } = await pool.query('DELETE FROM tasks WHERE id = $1 AND user_id = $2', [taskId, userId]);
  return rowCount > 0;
}
