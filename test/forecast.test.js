import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildView, etInstant, keepPastHours, slim } from '../forecast.js';

// A real weather.gov response, saved on Saturday December 26, 2026.
const raw = JSON.parse(readFileSync(new URL('./grid-2026-12-26.json', import.meta.url)));
const data = slim(raw);
const at = (iso) => Date.parse(iso);
const numbers = (rows, ...keys) => rows.map((r) => keys.map((k) => r[k]));

test('shows Monday and the three days after it', () => {
  const view = buildView(data, at('2026-12-28T06:30:00-05:00'));
  assert.deepEqual(numbers(view.hours, 'actual', 'feels', 'precip'), [
    [44, 35, 100], [44, 35, 100], [46, 37, 100], [46, 37, 95],
  ]);
  // Tuesday is 3%, not the 75% left over from just after midnight.
  assert.deepEqual(numbers(view.days, 'low', 'high', 'precip'), [
    [36, 45, 3], [31, 41, 1], [30, 44, 0],
  ]);
});

test('switches to tomorrow at 2pm ET', () => {
  const before = buildView(data, at('2026-12-27T13:59:00-05:00'));
  const after = buildView(data, at('2026-12-27T14:00:00-05:00'));
  assert.equal(before.date, at('2026-12-27T12:00:00-05:00'));
  assert.equal(after.date, at('2026-12-28T12:00:00-05:00'));
});

test('crosses the end of a year', () => {
  const view = buildView(data, at('2026-12-31T15:00:00-05:00'));
  assert.equal(view.date, at('2027-01-01T12:00:00-05:00'));
  assert.equal(view.hours[0].actual, 32);
});

test('Eastern hours are right on both sides of clock changes', () => {
  assert.equal(etInstant(2027, 3, 13, 7), at('2027-03-13T07:00:00-05:00'));
  assert.equal(etInstant(2027, 3, 14, 7), at('2027-03-14T07:00:00-04:00'));
  assert.equal(etInstant(2027, 11, 6, 7), at('2027-11-06T07:00:00-04:00'));
  assert.equal(etInstant(2027, 11, 7, 7), at('2027-11-07T07:00:00-05:00'));
  assert.equal(etInstant(2027, 7, 1, 22), at('2027-07-01T22:00:00-04:00'));
});

test('missing data is null, never zero', () => {
  const view = buildView(data, at('2027-02-01T09:00:00-05:00'));
  assert.deepEqual(numbers(view.hours, 'actual', 'feels', 'precip')[0], [null, null, null]);
  assert.deepEqual(numbers(view.days, 'low', 'high', 'precip')[0], [null, null, null]);
});

test('keeps earlier numbers for hours a new forecast has dropped', () => {
  const now = at('2026-12-28T12:30:00-05:00');
  const full = buildView(data, now);
  const trimmed = { ...data, temperature: data.temperature.filter(
    ({ validTime }) => Date.parse(validTime.split('/')[0]) >= at('2026-12-28T12:00:00-05:00')) };
  const later = buildView(trimmed, now);
  assert.equal(later.hours[0].actual, null);
  assert.equal(keepPastHours(later, full.hours).hours[0].actual, 44);
  assert.equal(keepPastHours(later, []).hours[0].actual, null);
});

test('rejects a response without the data we need', () => {
  assert.throws(() => slim({ updateTime: 'x' }), /Missing temperature/);
});
