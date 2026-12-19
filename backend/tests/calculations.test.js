const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { mortalityRatePct } = require('../utils/calculations');

describe('mortalityRatePct', () => {
  test('5 dead, 495 alive = 1%', () => {
    assert.equal(mortalityRatePct(5, 495), 1);
  });

  test('no deaths = 0%', () => {
    assert.equal(mortalityRatePct(0, 500), 0);
  });

  test('no birds and no deaths = 0 (divide by zero hoy na)', () => {
    assert.equal(mortalityRatePct(0, 0), 0);
  });

  test('sob bird mara gele = 100%', () => {
    assert.equal(mortalityRatePct(10, 0), 100);
  });

  test('2 decimal e round kore', () => {
    assert.equal(mortalityRatePct(1, 2), 33.33);
  });
});
