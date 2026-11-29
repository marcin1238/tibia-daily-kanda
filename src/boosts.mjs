import { URLS } from './config.mjs';
import { attempt, fetchText } from './http.mjs';
import { parseOfficialBoosts } from './sources/official-boosts.mjs';
import { clean } from './text.mjs';

const UNAVAILABLE = {
  creature: { value: 'Unavailable', fresh: true },
  boss: { value: 'Unavailable', fresh: true },
  source: 'unavailable',
};

async function fromTibiaCom() {
  const { creature, boss } = parseOfficialBoosts(await fetchText(URLS.officialBoosts));
  return { creature: { value: creature, fresh: true }, boss: { value: boss, fresh: true }, source: 'tibia.com' };
}

async function fromTibiaData(fetchFresh) {
  const [creatures, bosses] = await Promise.all([fetchFresh('/creatures'), fetchFresh('/boostablebosses')]);
  const creature = clean(creatures.data.creatures?.boosted?.name);
  const boss = clean(bosses.data.boostable_bosses?.boosted?.name);
  if (!creature || !boss) throw new Error('Missing boosted values');
  return {
    creature: { value: creature, fresh: creatures.fresh },
    boss: { value: boss, fresh: bosses.fresh },
    source: creatures.fresh && bosses.fresh ? 'TibiaData' : 'TibiaData (stale)',
  };
}

/** Boosted creature and boss, preferring tibia.com (often blocked) over TibiaData. */
export async function getBoosts(fetchFresh) {
  return await attempt('Official boosts', fromTibiaCom)
    ?? await attempt('TibiaData boosts', () => fromTibiaData(fetchFresh))
    ?? UNAVAILABLE;
}
