import * as courses from '../models/courseModel.js';

export async function index(req, res, next) {
  try {
    const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (query.length > 100) return res.status(400).json({ message: 'Course search must be 100 characters or fewer.' });
    res.json(await courses.listCourses(req.user.id, query));
  } catch (err) { next(err); }
}
export async function create(req, res, next) {
  try {
    const body = req.body || {};
    if (typeof body.name !== 'string' || !body.name.trim()) return res.status(400).json({ message: 'A course name is required.' });
    if (body.name.length > 120) return res.status(400).json({ message: 'Course name must be 120 characters or fewer.' });
    if (body.code && (typeof body.code !== 'string' || body.code.length > 30)) return res.status(400).json({ message: 'Course code must be 30 characters or fewer.' });
    if (body.color && !/^#[0-9a-f]{6}$/i.test(body.color)) return res.status(400).json({ message: 'Course color must be a six-digit hex color.' });
    res.status(201).json(await courses.createCourse(req.user.id, body));
  } catch (err) { next(err); }
}
