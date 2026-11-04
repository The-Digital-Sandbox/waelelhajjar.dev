import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stackProgress } from '../js/stack.js';

test('next card at the bottom of the viewport leaves this one uncovered', () => assert.equal(stackProgress(900, 900), 0));
test('next card half way up covers half', () => assert.equal(stackProgress(450, 900), 0.5));
test('next card at or above the top covers fully', () => {
  assert.equal(stackProgress(0, 900), 1);
  assert.equal(stackProgress(-300, 900), 1);
});
test('clamps below the viewport', () => assert.equal(stackProgress(1800, 900), 0));
