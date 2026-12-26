// Turns weather.gov grid data into what the page shows. No DOM or network here.

const HOUR = 3600e3;
export const HOURS = [7, 8, 12, 13];
const ROLLOVER_HOUR = 14;
const SERIES = [
  'temperature',
  'apparentTemperature',
  'probabilityOfPrecipitation',
  'maxTemperature',
  'minTemperature',
];

const etFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  hourCycle: 'h23',
  year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric',
});

function etParts(ms) {
  const parts = {};
  for (const { type, value } of etFormat.formatToParts(ms)) parts[type] = Number(value);
  return parts;
}

// The instant of a given hour in Eastern Time. `day` may run past the month's end.
export function etInstant(year, month, day, hour) {
  const standard = Date.UTC(year, month - 1, day, hour + 5);
  return etParts(standard).hour === hour ? standard : standard - HOUR;
}

function parseInterval(validTime) {
  const [start, duration] = validTime.split('/');
  const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/.exec(duration);
  if (!m) throw new Error(`Unexpected duration: ${duration}`);
  const [days, hours, minutes] = m.slice(1).map((n) => Number(n ?? 0));
  const from = Date.parse(start);
  return [from, from + (days * 24 + hours + minutes / 60) * HOUR];
}

function valueAt(series, ms) {
  for (const { validTime, value } of series) {
    const [from, to] = parseInterval(validTime);
    if (ms >= from && ms < to) return value;
  }
  return null;
}

const toF = (c) => (c === null ? null : Math.round((c * 9) / 5 + 32));
const toPercent = (p) => (p === null ? null : Math.round(p));

// Keep only what the page needs, so it can be stored on the phone.
export function slim(properties) {
  const out = { updateTime: properties.updateTime };
  for (const name of SERIES) {
    if (!Array.isArray(properties[name]?.values)) throw new Error(`Missing ${name}`);
    out[name] = properties[name].values.map(({ validTime, value }) => ({ validTime, value }));
  }
  return out;
}

export function buildView(data, now) {
  const today = etParts(now);
  const shown = today.day + (today.hour >= ROLLOVER_HOUR ? 1 : 0);
  const at = (day, hour) => etInstant(today.year, today.month, day, hour);

  const hours = HOURS.map((hour) => {
    const time = at(shown, hour);
    return {
      time,
      actual: toF(valueAt(data.temperature, time)),
      feels: toF(valueAt(data.apparentTemperature, time)),
      precip: toPercent(valueAt(data.probabilityOfPrecipitation, time)),
    };
  });

  const days = [1, 2, 3].map((offset) => {
    const day = shown + offset;
    const chances = [];
    for (let hour = 7; hour < 23; hour++) {
      const chance = valueAt(data.probabilityOfPrecipitation, at(day, hour));
      if (chance !== null) chances.push(chance);
    }
    return {
      time: at(day, 12),
      low: toF(valueAt(data.minTemperature, at(day, 5))),
      high: toF(valueAt(data.maxTemperature, at(day, 13))),
      precip: chances.length ? toPercent(Math.max(...chances)) : null,
    };
  });

  return { date: at(shown, 12), hours, days };
}

// New forecasts can drop hours that have passed. Keep the last numbers we had for them.
export function keepPastHours(view, previousHours = []) {
  const hours = view.hours.map((hour) => {
    if (hour.actual !== null) return hour;
    return previousHours.find((p) => p.time === hour.time) ?? hour;
  });
  return { ...view, hours };
}
