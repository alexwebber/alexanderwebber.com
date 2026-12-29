import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tickTasks } from './tick-tasks.mjs';

const FILE = '# Tasks\r\n- [ ] T001 one\r\n  - an older note\r\n- [X] T002 two\r\n- [ ] T0011 longer id\r\n';
test('ticks and notes, keeping CRLF and the byte-order mark', () => {
  const r = tickTasks(`\uFEFF${FILE}`, { tasks: ['t001', 'T002'], note: ' done ' });
  assert.equal(r.text, `\uFEFF${FILE}`.replace('- [ ] T001 one', '- [X] T001 one').replace('older note\r\n', 'older note\r\n  - done\r\n'));
  assert.deepEqual([r.ticked, r.already, r.bom], [['T001'], ['T002'], true]);
});
test('a note with no tick, after a last line with no ending', () => {
  assert.equal(tickTasks('- [ ] T001 one', { tasks: ['T001'], note: 'n', tick: false }).text, '- [ ] T001 one\n  - n');
});
test('refuses an unknown id and a malformed one', () => {
  assert.throws(() => tickTasks(FILE, { tasks: ['T001', 'T009'] }), /No task T009/);
  assert.throws(() => tickTasks(FILE, { tasks: ['1'] }), /Not a task id/);
});
