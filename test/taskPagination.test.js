import assert from 'node:assert/strict';
import test from 'node:test';
import { index } from '../src/controllers/taskController.js';
import { pool } from '../src/db.js';

function response() {
  return {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
}

test('task list pagination applies a stable SQL limit and offset', async () => {
  const originalQuery = pool.query;
  let query;
  pool.query = async (text, values) => {
    query = { text, values };
    return { rows: [{ id: 8 }] };
  };
  try {
    const res = response();
    await index({ query: { completed: 'false', limit: '10', offset: '20' }, user: { id: 3 } }, res, assert.fail);
    assert.deepEqual(res.body, [{ id: 8 }]);
    assert.match(query.text, /ORDER BY t\.completed ASC, t\.due_date ASC NULLS LAST, t\.id ASC LIMIT \$3 OFFSET \$4/);
    assert.deepEqual(query.values, [3, false, 10, 20]);
  } finally {
    pool.query = originalQuery;
  }
});

test('pagination defaults to 50 tasks and offset zero when enabled', async () => {
  const originalQuery = pool.query;
  let query;
  pool.query = async (text, values) => {
    query = { text, values };
    return { rows: [] };
  };
  try {
    const res = response();
    await index({ query: { offset: '5' }, user: { id: 3 } }, res, assert.fail);
    assert.deepEqual(query.values, [3, 50, 5]);
    assert.match(query.text, /LIMIT \$2 OFFSET \$3/);
  } finally {
    pool.query = originalQuery;
  }
});

test('pagination defaults offset to zero when only limit is provided', async () => {
  const originalQuery = pool.query;
  let query;
  pool.query = async (text, values) => {
    query = { text, values };
    return { rows: [] };
  };
  try {
    const res = response();
    await index({ query: { limit: '25' }, user: { id: 3 } }, res, assert.fail);
    assert.deepEqual(query.values, [3, 25, 0]);
  } finally {
    pool.query = originalQuery;
  }
});

test('task list rejects invalid pagination without querying the database', async () => {
  const originalQuery = pool.query;
  pool.query = async () => {
    assert.fail('database should not be queried for invalid pagination');
  };
  try {
    const res = response();
    await index({ query: { limit: '101' }, user: { id: 3 } }, res, assert.fail);
    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body, { message: 'Limit must be an integer between 1 and 100.' });
  } finally {
    pool.query = originalQuery;
  }
});

test('task list stays unpaginated when pagination parameters are omitted', async () => {
  const originalQuery = pool.query;
  let query;
  pool.query = async (text, values) => {
    query = { text, values };
    return { rows: [] };
  };
  try {
    const res = response();
    await index({ query: {}, user: { id: 3 } }, res, assert.fail);
    assert.doesNotMatch(query.text, /\bLIMIT\b|\bOFFSET\b/);
    assert.deepEqual(query.values, [3]);
  } finally {
    pool.query = originalQuery;
  }
});
