import * as cheerio from 'cheerio';
import { clean } from '../text.mjs';

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const RANGE = /^([A-Za-z]{3})\s+(\d{1,2})\s*[–-]\s*(?:([A-Za-z]{3})\s+)?(\d{1,2})$/;
const monthOf = name => MONTHS[name?.toLowerCase()];
const toDate = (year, month, day) => `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

// TibiaGG publishes an explicitly dated yearly table.
// We deliberately do NOT project yearly events into a different year.
export function parseTibiaGGEvents(html) {
  const $ = cheerio.load(html);
  const year = Number(clean($.root().text()).match(/yearly events of (20\d\d)/i)?.[1]);
  if (!year) throw new Error('Could not establish source year');
  const events = [];
  $('table tr').each((_, tr) => {
    const cells = $(tr).find('td').map((_, td) => clean($(td).text())).get();
    if (cells.length < 3) return;
    const match = cells[0].match(RANGE);
    if (!match) return;
    const startMonth = monthOf(match[1]);
    const endMonth = match[3] ? monthOf(match[3]) : startMonth;
    if (!startMonth || !endMonth) return;
    const start = toDate(year, startMonth, match[2]);
    const end = toDate(endMonth < startMonth ? year + 1 : year, endMonth, match[4]);
    if (start >= end) return;
    events.push({ title: cells[1], description: cells[2], start, end });
  });
  if (events.length < 10) throw new Error(`Only ${events.length} dated events parsed`);
  return events;
}
