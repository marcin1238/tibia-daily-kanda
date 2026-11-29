import { clean } from './text.mjs';

/**
 * Kills of `race` on `world` during the previous server day.
 * Resolves to `{ value, fresh }`; `value` is null when the API has no record.
 */
export async function getLastDayKills(fetchFresh, world, race) {
  const { data, fresh } = await fetchFresh(`/killstatistics/${world}`);
  const entries = data.killstatistics?.entries;
  if (!Array.isArray(entries)) throw new Error('Bad kill statistics response');
  const record = entries.find(entry => clean(entry.race).toLowerCase() === race.toLowerCase());
  return { value: Number.isInteger(record?.last_day_killed) ? record.last_day_killed : null, fresh };
}
