import { SERVER_SAVE_HOUR, TIME_ZONE } from './config.mjs';

// Calendar dates are 'YYYY-MM-DD' strings; noon UTC keeps arithmetic clear of DST edges.
const DAY_MS = 86_400_000;
const noonUtc = date => Date.parse(`${date}T12:00:00Z`);
const pad = number => String(number).padStart(2, '0');

export const plusDays = (date, days) => new Date(noonUtc(date) + days * DAY_MS).toISOString().slice(0, 10);
export const daysBetween = (from, to) => Math.round((noonUtc(to) - noonUtc(from)) / DAY_MS);
export const weekdayOf = date => new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' }).format(noonUtc(date));
export const formatDate = date => new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
}).format(noonUtc(date));

export function addMonths(year, month, delta) {
  const date = new Date(Date.UTC(year, month - 1 + delta, 1));
  return [date.getUTCFullYear(), date.getUTCMonth() + 1];
}

function utcOffset(date) {
  const name = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, timeZoneName: 'longOffset' })
    .formatToParts(noonUtc(date)).find(part => part.type === 'timeZoneName').value;
  return name === 'GMT' ? '+00:00' : name.slice(3);
}

/** Instant (ms) of the server save that starts the server day `date`. */
export const serverSaveAt = date => Date.parse(`${date}T${pad(SERVER_SAVE_HOUR)}:00:00${utcOffset(date)}`);

/** A Tibia day runs from one 10:00 Europe/Warsaw server save until the next. */
export function serverDayOf(now) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
  }).formatToParts(now).map(part => [part.type, part.value]));
  const wallDate = `${parts.year}-${parts.month}-${parts.day}`;
  return Number(parts.hour) >= SERVER_SAVE_HOUR ? wallDate : plusDays(wallDate, -1);
}

export function createServerDay(now) {
  const date = serverDayOf(now);
  return { now, date, weekday: weekdayOf(date), startedAt: serverSaveAt(date) };
}
