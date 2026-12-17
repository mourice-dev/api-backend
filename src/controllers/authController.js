import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import * as users from '../models/userModel.js';
import { jwtSecret } from '../config.js';

function tokenFor(user) {
  return jwt.sign({ id: user.id, email: user.email, name: user.name }, jwtSecret, { expiresIn: '7d' });
}

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body || {};
    if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !email.trim() || typeof password !== 'string') return res.status(400).json({ message: 'Name, email, and password are required.' });
    if (name.trim().length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return res.status(400).json({ message: 'Enter a valid name and email address.' });
    if (password.length < 8) return res.status(400).json({ message: 'Choose a password with at least 8 characters.' });
    if (await users.findByEmail(email.toLowerCase())) return res.status(409).json({ message: 'An account with that email already exists.' });
    const user = await users.createUser(name.trim(), email.toLowerCase(), await bcrypt.hash(password, 12));
    res.status(201).json({ token: tokenFor(user), user });
  } catch (err) { next(err); }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    const user = typeof email === 'string' && typeof password === 'string' ? await users.findByEmail(email.toLowerCase()) : null;
    if (!user || !(await bcrypt.compare(password || '', user.password_hash))) return res.status(401).json({ message: 'That email and password do not match.' });
    const { password_hash: _passwordHash, ...safeUser } = user;
    res.json({ token: tokenFor(safeUser), user: safeUser });
  } catch (err) { next(err); }
}
