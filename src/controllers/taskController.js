import * as tasks from '../models/taskModel.js';
import * as courses from '../models/courseModel.js';

function validId(id) { return /^\d+$/.test(String(id)) && Number(id) > 0; }
function validTaskFields(body, { creating = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'Request body must be a JSON object.';
  if (creating && (typeof body.title !== 'string' || !body.title.trim())) return 'A task title is required.';
  if (body.title !== undefined && (typeof body.title !== 'string' || !body.title.trim() || body.title.length > 240)) return 'Task title must be between 1 and 240 characters.';
  if (body.priority !== undefined && !['low', 'medium', 'high'].includes(body.priority)) return 'Priority must be low, medium, or high.';
  if (body.dueDate !== undefined && body.dueDate !== null) {
    if (typeof body.dueDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(body.dueDate)) return 'Due date must use YYYY-MM-DD format.';
    const date = new Date(`${body.dueDate}T00:00:00Z`);
    if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== body.dueDate) return 'Due date must be a real calendar date.';
  }
  if (body.completed !== undefined && typeof body.completed !== 'boolean') return 'Completed must be true or false.';
  if (body.courseId !== undefined && body.courseId !== null && !validId(body.courseId)) return 'Course ID must be a positive integer.';
  return null;
}

export async function index(req, res, next) {
  try {
    const filters = {};
    if (req.query.overdue !== undefined) {
      if (!['true', 'false'].includes(req.query.overdue)) return res.status(400).json({ message: 'Overdue filter must be true or false.' });
      if (req.query.overdue === 'true') {
        filters.overdue = true;
      }
    }
    if (req.query.completed !== undefined) {
      if (!['true', 'false'].includes(req.query.completed)) return res.status(400).json({ message: 'Completed filter must be true or false.' });
      filters.completed = req.query.completed === 'true';
    }
    if (req.query.priority !== undefined) {
      if (!['low', 'medium', 'high'].includes(req.query.priority)) return res.status(400).json({ message: 'Priority must be low, medium, or high.' });
      filters.priority = req.query.priority;
    }
    if (req.query.courseId !== undefined) {
      if (!validId(req.query.courseId)) return res.status(400).json({ message: 'Course ID must be a positive integer.' });
      filters.courseId = Number(req.query.courseId);
    }
    for (const field of ['dueBefore', 'dueAfter']) {
      if (req.query[field] !== undefined) {
        const value = req.query[field];
        if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return res.status(400).json({ message: `${field} must use YYYY-MM-DD format.` });
        const date = new Date(`${value}T00:00:00Z`);
        if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== value) return res.status(400).json({ message: `${field} must be a real calendar date.` });
        filters[field] = value;
      }
    }
    if (req.query.limit !== undefined || req.query.offset !== undefined) {
      const limit = req.query.limit === undefined ? '50' : req.query.limit;
      const offset = req.query.offset === undefined ? '0' : req.query.offset;
      if (typeof limit !== 'string' || !/^\d+$/.test(limit) || !Number.isSafeInteger(Number(limit)) || Number(limit) < 1 || Number(limit) > 100) {
        return res.status(400).json({ message: 'Limit must be an integer between 1 and 100.' });
      }
      if (typeof offset !== 'string' || !/^\d+$/.test(offset) || !Number.isSafeInteger(Number(offset))) {
        return res.status(400).json({ message: 'Offset must be a non-negative integer.' });
      }
      filters.limit = Number(limit);
      filters.offset = Number(offset);
    }
    res.json(await tasks.listTasks(req.user.id, filters));
  } catch (err) { next(err); }
}
export async function show(req, res, next) {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Task ID must be a positive integer.' });
    const task = await tasks.getTask(req.user.id, req.params.id);
    task ? res.json(task) : res.status(404).json({ message: 'Task not found.' });
  } catch (err) { next(err); }
}
export async function create(req, res, next) {
  try {
    const error = validTaskFields(req.body, { creating: true });
    if (error) return res.status(400).json({ message: error });
    if (req.body.courseId && !(await courses.belongsToUser(req.user.id, req.body.courseId))) return res.status(400).json({ message: 'Choose one of your own courses.' });
    res.status(201).json(await tasks.createTask(req.user.id, req.body));
  } catch (err) { next(err); }
}
export async function update(req, res, next) {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Task ID must be a positive integer.' });
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? { ...req.body } : req.body;
    if (body && body.courseId === undefined && body.course_id !== undefined) body.courseId = body.course_id;
    const error = validTaskFields(body);
    if (error) return res.status(400).json({ message: error });
    if (body.courseId && !(await courses.belongsToUser(req.user.id, body.courseId))) return res.status(400).json({ message: 'Choose one of your own courses.' });
    const task = await tasks.updateTask(req.user.id, req.params.id, body);
    task ? res.json(task) : res.status(404).json({ message: 'Task not found.' });
  } catch (err) { next(err); }
}
export async function remove(req, res, next) {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Task ID must be a positive integer.' });
    const deleted = await tasks.deleteTask(req.user.id, req.params.id);
    deleted ? res.status(200).json({ message: 'Task deleted successfully.', id: Number(req.params.id) }) : res.status(404).json({ message: 'Task not found.' });
  } catch (err) { next(err); }
}
