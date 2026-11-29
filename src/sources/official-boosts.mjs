import * as cheerio from 'cheerio';
import { clean } from '../text.mjs';

// Tibia.com puts the two boosted values in the page's RightArtwork header.
// These selectors match the ones used by the actively maintained Tibia.py parser.
export function parseOfficialBoosts(html) {
  const $ = cheerio.load(html);
  const parse = id => clean($(`#RightArtwork #${id}, #${id}`).first().attr('title'))
    .replace(/^Today.s boosted (?:creature|boss):\s*/i, '').trim();
  const creature = parse('Monster');
  const boss = parse('Boss');
  if (!creature || !boss) throw new Error('Missing #Monster or #Boss header data');
  return { creature, boss };
}
