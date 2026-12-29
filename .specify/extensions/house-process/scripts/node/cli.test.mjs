import assert from 'node:assert/strict';
import { test } from 'node:test';
import { list } from './cli.mjs';
import { HERE, script } from './testing.mjs';

test('a list option takes commas, repeats and both', () => {
  assert.deepEqual(list(['a,b', ' c ']), ['a', 'b', 'c']);
  assert.deepEqual(list('a,,b'), ['a', 'b']);
  assert.deepEqual(list(undefined), []);
});

test('a wrong option prints the usage and exits 2', () => {
  const r = script('tick-tasks.mjs', ['-File', 'x'], HERE);
  assert.equal(r.code, 2);
  assert.match(r.err, /--tasks T011,T012/);
});
