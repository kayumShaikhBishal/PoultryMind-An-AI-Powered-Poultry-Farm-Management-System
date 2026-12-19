// Unit tests for middleware/asyncHandler.js (async error forwarding). No database needed.
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const ah = require('../../middleware/asyncHandler');

describe('asyncHandler', () => {
  test('passes req, res and next to the wrapped handler', async () => {
    let seen;
    const req = {}; const res = {}; const next = () => {};
    await ah(async (a, b, c) => { seen = [a, b, c]; })(req, res, next);
    assert.equal(seen[0], req);
    assert.equal(seen[1], res);
    assert.equal(seen[2], next);
  });

  test('an error thrown in an async handler goes to next(err) instead of crashing', async () => {
    let received;
    await ah(async () => { throw new Error('database down'); })({}, {}, (err) => { received = err; });
    assert.ok(received instanceof Error);
    assert.equal(received.message, 'database down');
  });

  test('a rejected promise is also forwarded to next(err)', async () => {
    let received;
    await ah(() => Promise.reject(new Error('timeout')))({}, {}, (err) => { received = err; });
    assert.equal(received.message, 'timeout');
  });

  test('a successful handler does not call next', async () => {
    let called = false;
    await ah(async () => 'ok')({}, {}, () => { called = true; });
    assert.equal(called, false);
  });
});
