// Entry point: gathers today's Kanda data and posts it to Discord.
//
// Environment:
//   DISCORD_WEBHOOK_URL   webhook to post to (not needed with DRY_RUN=1)
//   DRY_RUN=1             print the payload instead of posting
//   TEST_NOW              ISO instant to use instead of the current time
//   FRESH_WAIT_MINUTES    how long to wait for TibiaData to refresh after server save (default 120)
//   FRESH_RETRY_SECONDS   delay between TibiaData freshness retries (default 300)
import { getBoosts } from './src/boosts.mjs';
import { WORLD } from './src/config.mjs';
import { buildPayload, postToDiscord } from './src/discord.mjs';
import { eventsByStatus, getEvents } from './src/events.mjs';
import { attempt } from './src/http.mjs';
import { getLastDayKills } from './src/kill-statistics.mjs';
import { dreamCourtsBoss, rashidCity, tibiadromeRotation } from './src/rotations.mjs';
import { createTibiaDataClient } from './src/tibiadata.mjs';
import { createServerDay } from './src/time.mjs';

const env = process.env;
const dryRun = env.DRY_RUN === '1';
const webhookUrl = env.DISCORD_WEBHOOK_URL;
if (!webhookUrl && !dryRun) throw new Error('Missing DISCORD_WEBHOOK_URL');

const day = createServerDay(env.TEST_NOW ? new Date(env.TEST_NOW) : new Date());
const fetchFresh = createTibiaDataClient({
  freshAfter: day.startedAt,
  maxWaitMs: Number(env.FRESH_WAIT_MINUTES ?? 120) * 60_000,
  retryMs: Number(env.FRESH_RETRY_SECONDS ?? 300) * 1000,
});

const [boosts, ichgahalKills, eventsData] = await Promise.all([
  getBoosts(fetchFresh),
  attempt('Ichgahal', () => getLastDayKills(fetchFresh, WORLD, 'Ichgahal')),
  getEvents(day.date),
]);

const payload = buildPayload({
  day,
  boosts,
  ichgahalKills,
  dreamCourts: dreamCourtsBoss(day.date),
  tibiadrome: tibiadromeRotation(day.date),
  rashid: rashidCity(day.weekday),
  events: eventsByStatus(eventsData.events, day.date),
});

if (dryRun) {
  console.log(JSON.stringify(payload, null, 2));
} else {
  await postToDiscord(webhookUrl, payload);
  console.log(`Posted ${day.date}; boosts ${boosts.source}; events ${eventsData.source}`);
}
