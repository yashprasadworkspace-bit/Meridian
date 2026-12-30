import test from 'node:test';
import assert from 'node:assert/strict';
import { getPresenceMeta, SELECTABLE_PRESENCE_STATUSES } from './presence';

test('online status uses solid emerald dot with soft halo', () => {
  const meta = getPresenceMeta('online');
  assert.equal(meta.label, 'Online');
  assert.equal(meta.icon, 'dot');
  assert.equal(meta.colorHex, '#10b981');
  assert.equal(meta.badgeClassName, 'shadow-[0_0_8px_rgba(16,185,129,0.7)]');
});

test('idle status uses amber moon icon', () => {
  const meta = getPresenceMeta('idle');
  assert.equal(meta.label, 'Idle');
  assert.equal(meta.icon, 'moon');
  assert.equal(meta.colorHex, '#f59e0b');
});

test('dnd status uses rose minus-circle icon', () => {
  const meta = getPresenceMeta('dnd');
  assert.equal(meta.label, 'Do Not Disturb');
  assert.equal(meta.icon, 'minus-circle');
  assert.equal(meta.colorHex, '#f43f5e');
});

test('invisible and offline share slate circle-dashed visual', () => {
  const invisible = getPresenceMeta('invisible');
  const offline = getPresenceMeta('offline');
  assert.equal(invisible.label, 'Invisible');
  assert.equal(offline.label, 'Offline');
  assert.equal(invisible.icon, 'circle-dashed');
  assert.equal(offline.icon, 'circle-dashed');
  assert.equal(invisible.colorHex, '#64748b');
  assert.equal(offline.colorHex, '#64748b');
});

test('selectable statuses exclude offline', () => {
  assert.deepEqual(SELECTABLE_PRESENCE_STATUSES, ['online', 'idle', 'dnd', 'invisible']);
});
