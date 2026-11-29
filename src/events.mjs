import { EVENTS_SNAPSHOT, URLS } from './config.mjs';
import { attempt, fetchText } from './http.mjs';
import { parseOfficialCalendar } from './sources/official-calendar.mjs';
import { parseTibiaGGEvents } from './sources/tibiagg-events.mjs';
import { clean } from './text.mjs';
import { addMonths, plusDays } from './time.mjs';

// Events are `{ title, description, start, end }`, active from the server save on
// `start` until the server save on `end` (end-exclusive).

const DOUBLE_XP = { key: 'double-experience-and-skill', title: 'Double Experience and Skill' };

// Different sources name the same event differently; this key identifies it.
function eventKey(title) {
  const text = clean(title).toLowerCase();
  if (/^(xp\/skill event|double xp.*skill|double experience.*skill)$/.test(text)) return DOUBLE_XP.key;
  return text.replace(/[^a-z0-9]/g, '');
}

function consecutiveRanges(sortedDates) {
  const ranges = [];
  for (const date of sortedDates) {
    const last = ranges.at(-1);
    if (last && plusDays(last.end, 1) === date) last.end = date;
    else ranges.push({ start: date, end: date });
  }
  return ranges;
}

/** Merges consecutive calendar days that show the same event into single events. */
export function eventsFromDays(days) {
  const byKey = new Map();
  for (const day of days) {
    for (const entry of day.entries) {
      const key = eventKey(entry.title);
      if (!byKey.has(key)) {
        const title = key === DOUBLE_XP.key ? DOUBLE_XP.title : entry.title;
        byKey.set(key, { title, description: entry.description, dates: new Set() });
      }
      byKey.get(key).dates.add(day.date);
    }
  }
  return [...byKey.values()].flatMap(({ title, description, dates }) =>
    consecutiveRanges([...dates].sort()).map(range => ({ title, description, ...range })));
}

async function officialEvents(date) {
  const [year, month] = date.split('-').map(Number);
  const pages = await Promise.all([0, 1].map(offset => {
    const [y, m] = addMonths(year, month, offset);
    return attempt(`Official events ${y}-${m}`, async () =>
      parseOfficialCalendar(await fetchText(`${URLS.officialCalendar}&calendarmonth=${m}&calendaryear=${y}`)));
  }));
  if (!pages.some(Boolean)) throw new Error('Official website blocked or HTML structure changed');
  const events = eventsFromDays(pages.filter(Boolean).flat());
  if (!events.length) throw new Error('No events found on official calendar');
  return { events, source: 'Tibia.com calendar' };
}

async function fallbackEvents() {
  const live = await attempt('TibiaGG events', async () => parseTibiaGGEvents(await fetchText(URLS.tibiaGGEvents)), []);
  // The official snapshot wins when both sources describe the same occurrence.
  const merged = new Map([...live, ...EVENTS_SNAPSHOT].map(event => [`${eventKey(event.title)}|${event.start}`, event]));
  return {
    events: [...merged.values()],
    source: live.length ? 'TibiaGG yearly table + official 2026 snapshot' : 'official Nov/Dec 2026 snapshot (limited)',
  };
}

/** Events around server day `date`: official calendar first, then fallbacks. */
export async function getEvents(date) {
  return await attempt('Official event calendar', () => officialEvents(date)) ?? fallbackEvents();
}

/** Splits events into those active on server day `date` and those starting within `horizonDays`. */
export function eventsByStatus(events, date, horizonDays = 28) {
  const horizon = plusDays(date, horizonDays);
  const active = events.filter(e => e.start <= date && date < e.end).sort((a, b) => a.end.localeCompare(b.end));
  const upcoming = events.filter(e => date < e.start && e.start <= horizon).sort((a, b) => a.start.localeCompare(b.start));
  return { active, upcoming };
}
