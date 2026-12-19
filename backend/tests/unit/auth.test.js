// Unit tests for middleware/auth.js (JWT login token check). No database needed.
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const JWT_SECRET = require('../../config/secret');
const authenticateToken = require('../../middleware/auth');
const { fakeRes } = require('./helpers');

const user = { id: 7, email: 'farmer@test.edu', full_name: 'Test Farmer', farm_name: 'Test Farm' };

// Runs the middleware and reports whether next() was called
function run(authorization) {
  const req = { headers: authorization === undefined ? {} : { authorization } };
  const res = fakeRes();
  let nextCalled = false;
  authenticateToken(req, res, () => { nextCalled = true; });
  return { req, res, nextCalled };
}

describe('authenticateToken middleware', () => {
  test('a valid token lets the request through and sets req.user', () => {
    const token = jwt.sign(user, JWT_SECRET, { expiresIn: '1h' });
    const { req, res, nextCalled } = run(`Bearer ${token}`);
    assert.equal(nextCalled, true);
    assert.equal(res.statusCode, 200);
    assert.equal(req.user.id, 7);
    assert.equal(req.user.email, 'farmer@test.edu');
  });

  test('missing Authorization header is rejected with 401', () => {
    const { res, nextCalled } = run(undefined);
    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
    assert.deepEqual(res.body, { message: 'Access token required' });
  });

  test('wrong scheme or empty token is rejected with 401', () => {
    const token = jwt.sign(user, JWT_SECRET);
    for (const h of [`Basic ${token}`, 'Bearer', 'Bearer ', token]) {
      const { res, nextCalled } = run(h);
      assert.equal(nextCalled, false, h);
      assert.equal(res.statusCode, 401, h);
    }
  });

  test('a garbage token is rejected', () => {
    const { res, nextCalled } = run('Bearer not.a.real.token');
    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
    assert.deepEqual(res.body, { message: 'Invalid or expired token' });
  });

  test('a token signed with a different secret is rejected (cannot be forged)', () => {
    const forged = jwt.sign(user, 'some_other_secret');
    const { res, nextCalled } = run(`Bearer ${forged}`);
    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
  });

  test('an expired token is rejected', () => {
    const expired = jwt.sign({ ...user, exp: Math.floor(Date.now() / 1000) - 60 }, JWT_SECRET);
    const { res, nextCalled } = run(`Bearer ${expired}`);
    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
  });
});
