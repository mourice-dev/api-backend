import { pool } from '../db.js';

export async function findByEmail(email) {
  const { rows } = await pool.query('SELECT id, name, email, password_hash FROM users WHERE email = $1', [email]);
  return rows[0];
}

export async function createUser(name, email, passwordHash) {
  const { rows } = await pool.query(
    'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email',
    [name, email, passwordHash]
  );
  return rows[0];
}
