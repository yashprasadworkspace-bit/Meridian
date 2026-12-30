import test from 'node:test';
import assert from 'node:assert/strict';
import {
  nowISO,
  parseDate,
  formatExactTime,
  formatExactDate,
  formatExactDateTime,
  formatSmartDate,
  minutesAgoISO,
  hoursAgoISO,
  daysAgoISO,
} from './date';

test('nowISO returns a valid ISO string', () => {
  const iso = nowISO();
  assert.ok(typeof iso === 'string');
  const d = new Date(iso);
  assert.equal(isNaN(d.getTime()), false);
});

test('parseDate handles various inputs', () => {
  assert.equal(parseDate(null), null);
  assert.equal(parseDate(undefined), null);
  assert.equal(parseDate('invalid-date'), null);

  const valid = '2026-05-15T14:30:00.000Z';
  const parsed = parseDate(valid);
  assert.ok(parsed instanceof Date);
  assert.equal(parsed?.toISOString(), valid);
});

test('formatExactTime formats time string', () => {
  const d = new Date(2026, 4, 15, 14, 30, 0);
  const formatted = formatExactTime(d);
  assert.ok(formatted.includes('30'));
  assert.equal(formatExactTime('fallback'), 'fallback');
});

test('formatExactDate formats date string', () => {
  const d = new Date(2026, 4, 15, 14, 30, 0);
  const formatted = formatExactDate(d);
  assert.ok(formatted.includes('2026'));
  assert.equal(formatExactDate('raw'), 'raw');
});

test('formatExactDateTime combines date and time', () => {
  const d = new Date(2026, 4, 15, 14, 30, 0);
  const formatted = formatExactDateTime(d);
  assert.ok(formatted.includes('·'));
  assert.equal(formatExactDateTime('unknown'), 'unknown');
});

test('formatSmartDate returns exact time for today and date for other days', () => {
  const today = new Date();
  assert.ok(typeof formatSmartDate(today) === 'string');

  const past = new Date(2024, 0, 1);
  const formattedPast = formatSmartDate(past);
  assert.ok(formattedPast.includes('2024'));
});

test('offset helpers return valid ISO strings', () => {
  const m = minutesAgoISO(10);
  assert.ok(Date.now() - new Date(m).getTime() >= 9 * 60 * 1000);

  const h = hoursAgoISO(2);
  assert.ok(Date.now() - new Date(h).getTime() >= 1 * 60 * 60 * 1000);

  const d = daysAgoISO(1);
  assert.ok(Date.now() - new Date(d).getTime() >= 23 * 60 * 60 * 1000);
});
