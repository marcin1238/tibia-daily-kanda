import * as cheerio from 'cheerio';
import { clean } from '../text.mjs';
import { addMonths } from '../time.mjs';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];
const HEADER = new RegExp(`\\b(${MONTHS.join('|')})\\s+(\\d{4})\\b`, 'i');
const pad = number => String(number).padStart(2, '0');

// Each calendar day holds HelperDivIndicator popups whose onmouseover JS embeds
// pairs of HTML divs: event title followed by its description.
function parsePopups($, cell) {
  const result = [];
  $(cell).find('span.HelperDivIndicator[onmouseover]').each((_, element) => {
    const raw = $(element).attr('onmouseover') ?? '';
    const first = raw.indexOf(',');
    const second = raw.indexOf(',', first + 1);
    if (first < 0 || second < 0) return;
    const html = raw.slice(second + 1)
      .replace(/,\s*\);?\s*$/, '')
      .replace(/\\'/g, '"')
      .replace(/'/g, '')
      .trim();
    const nested = cheerio.load(`<section>${html}</section>`);
    const divs = nested('section div').map((_, el) => clean(nested(el).text())).get();
    for (let i = 0; i + 1 < divs.length; i += 2) {
      if (divs[i]) result.push({ title: divs[i].replace(/:$/, ''), description: divs[i + 1].replace(/^•\s*/, '') });
    }
  });
  return result;
}

/** Returns `[{ date, entries: [{ title, description }] }]` for every day cell in the grid. */
export function parseOfficialCalendar(html) {
  const $ = cheerio.load(html);
  const match = clean($('div.eventscheduleheaderdateblock').first().text()).match(HEADER);
  if (!match || !$('#eventscheduletable').length) throw new Error('Unknown Tibia calendar HTML');
  let year = Number(match[2]);
  let month = MONTHS.findIndex(name => name.toLowerCase() === match[1].toLowerCase()) + 1;
  // The grid starts with trailing days of the previous month and ends with leading days
  // of the next one, so a jump in day numbers marks a month boundary.
  let expected = 1;
  const days = [];
  $('#eventscheduletable td').each((_, cell) => {
    const day = Number(clean($(cell).find('div').first().text()));
    if (!Number.isInteger(day) || day < 1 || day > 31) return;
    if (expected < day) [year, month] = addMonths(year, month, -1);
    else if (day < expected) [year, month] = addMonths(year, month, 1);
    expected = day + 1;
    days.push({ date: `${year}-${pad(month)}-${pad(day)}`, entries: parsePopups($, cell) });
  });
  if (days.length < 28) throw new Error(`Only ${days.length} calendar dates decoded`);
  if (html.includes('HelperDivIndicator') && !days.some(d => d.entries.length)) {
    throw new Error('Event popups were not decoded');
  }
  return days;
}
