import { buildView, keepPastHours, slim } from './forecast.js';

const FORECAST_URL = 'https://api.weather.gov/gridpoints/OKX/39,56';
const STORE = 'quick-weather';
const DASH = '–';

const $ = (selector) => document.querySelector(selector);
const format = (options) => {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', ...options });
  return (ms) => f.format(ms);
};
const longDate = format({ weekday: 'long', month: 'long', day: 'numeric' });
const weekday = format({ weekday: 'short' });
const hourLabel = format({ hour: 'numeric' });
const clock = format({ hour: 'numeric', minute: '2-digit' });
const dayKey = format({ dateStyle: 'short' });
const lower = (time) => time.replace(/\s?([AP]M)/, (_, half) => ` ${half.toLowerCase()}`);

const degrees = (n) => (n === null ? DASH : `${n}°`.replace('-', '−'));
const percent = (n) => (n === null ? DASH : `${n}%`);

function element(tag, text = '', className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function rowHeader(text) {
  const th = element('th', text);
  th.scope = 'row';
  return th;
}

function row(...cells) {
  const tr = document.createElement('tr');
  tr.append(...cells);
  return tr;
}

function rangeCell({ low, high }, min, max) {
  const td = document.createElement('td');
  if (low === null || high === null) {
    td.textContent = `${degrees(low)} to ${degrees(high)}`;
    return td;
  }
  const position = (n) => ((n - min) / (max - min || 1)) * 100;
  const scale = element('div', '', 'scale');
  const lowLabel = element('span', degrees(low), 'low');
  const line = element('span', '', 'line');
  const highLabel = element('span', degrees(high), 'high');
  lowLabel.style.right = `${100 - position(low)}%`;
  line.style.left = `${position(low)}%`;
  line.style.right = `${100 - position(high)}%`;
  highLabel.style.left = `${position(high)}%`;
  scale.append(lowLabel, line, element('span', ' to ', 'sr-only'), highLabel);
  td.append(scale);
  return td;
}

function render(view) {
  $('#date').textContent = longDate(view.date);

  $('#hours tbody').replaceChildren(...view.hours.map((h) => row(
    rowHeader(lower(hourLabel(h.time))),
    element('td', degrees(h.actual), 'temp'),
    element('td', degrees(h.feels), 'temp'),
    element('td', percent(h.precip)),
  )));

  const temps = view.days.flatMap((d) => [d.low, d.high]).filter((n) => n !== null);
  const min = Math.min(...temps);
  const max = Math.max(...temps);
  $('#days tbody').replaceChildren(...view.days.map((d) => row(
    rowHeader(weekday(d.time)),
    rangeCell(d, min, max),
    element('td', percent(d.precip)),
  )));
}

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORE));
  } catch {
    return null;
  }
}

function save(state) {
  try {
    localStorage.setItem(STORE, JSON.stringify(state));
  } catch {
    // The page still works without storage.
  }
}

let state = load(); // { data, hours }
let failed = false;

function show() {
  if (!state) {
    $('#status').textContent = failed
      ? 'Could not reach the National Weather Service. Reopen to try again.'
      : 'Loading forecast…';
    return;
  }
  const now = Date.now();
  const view = keepPastHours(buildView(state.data, now), state.hours);
  state.hours = view.hours;
  save(state);
  render(view);

  const updated = Date.parse(state.data.updateTime);
  const day = dayKey(updated) === dayKey(now) ? '' : `${weekday(updated)} `;
  const time = `${day}${lower(clock(updated))}`;
  $('#status').textContent = failed
    ? `Could not refresh. Showing the forecast from ${time}`
    : `National Weather Service, updated ${time}`;
}

async function refresh() {
  try {
    const response = await fetch(FORECAST_URL, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`weather.gov returned ${response.status}`);
    const { properties } = await response.json();
    state = { data: slim(properties), hours: state?.hours };
    failed = false;
  } catch (error) {
    console.warn(error);
    failed = true;
  }
  show();
}

show();
refresh();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    show();
    refresh();
  }
});
window.addEventListener('online', refresh);

navigator.serviceWorker?.register('sw.js').catch((error) => console.warn(error));
