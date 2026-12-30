import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterQuickJumpItems,
  MERIDIAN_CHANGELOG,
  MERIDIAN_VERSION,
  type QuickJumpItem,
} from './quick-jump';

const SAMPLE_ITEMS: QuickJumpItem[] = [
  { id: 'r1', group: 'Rooms', label: 'Sample Room', subtitle: 'Room space' },
  { id: 'd1', group: 'Direct Messages', label: 'Contact A', subtitle: 'Available' },
  { id: 'd3', group: 'Direct Messages', label: 'Contact B', subtitle: 'Unavailable' },
  { id: 'a1', group: 'Actions', label: 'Account Settings', subtitle: 'Profile & appearance' },
];

test('empty query returns all items', () => {
  assert.equal(filterQuickJumpItems(SAMPLE_ITEMS, '   ').length, 4);
});

test('filters by label, subtitle, and group case-insensitively', () => {
  assert.deepEqual(
    filterQuickJumpItems(SAMPLE_ITEMS, 'contact b').map((i) => i.id),
    ['d3']
  );
  assert.deepEqual(
    filterQuickJumpItems(SAMPLE_ITEMS, 'unavailable').map((i) => i.id),
    ['d3']
  );
  assert.deepEqual(
    filterQuickJumpItems(SAMPLE_ITEMS, 'actions').map((i) => i.id),
    ['a1']
  );
});

test('returns empty array when nothing matches', () => {
  assert.equal(filterQuickJumpItems(SAMPLE_ITEMS, 'nonexistent').length, 0);
});

test('changelog top release matches current version', () => {
  assert.equal(MERIDIAN_VERSION, 'v0.9.4 · Beta');
  assert.equal(MERIDIAN_CHANGELOG[0].version, MERIDIAN_VERSION);
});
