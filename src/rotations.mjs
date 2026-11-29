import { DREAM_COURTS, RASHID, TIBIADROME } from './config.mjs';
import { daysBetween, plusDays, serverSaveAt } from './time.mjs';

const wrap = (index, length) => ((index % length) + length) % length;

/** Dream Courts arena boss on server day `date`. */
export function dreamCourtsBoss(date) {
  const { bosses, anchor } = DREAM_COURTS;
  return bosses[wrap(bosses.indexOf(anchor.boss) + daysBetween(anchor.date, date), bosses.length)];
}

/** Tibiadrome rotation running on server day `date`, with its reset date and instant (ms). */
export function tibiadromeRotation(date) {
  const { lengthDays, anchor } = TIBIADROME;
  const index = Math.floor(daysBetween(anchor.date, date) / lengthDays);
  const resetDate = plusDays(anchor.date, (index + 1) * lengthDays);
  return { number: anchor.rotation + index, resetDate, resetsAt: serverSaveAt(resetDate) };
}

/** Rashid's city; he moves at server save, so pass the server day's weekday. */
export const rashidCity = weekday => RASHID[weekday];
