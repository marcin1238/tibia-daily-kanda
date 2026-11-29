import { escapeMarkdown } from './text.mjs';
import { formatDate } from './time.mjs';

const MAX_EVENTS = 6;
const FIELD_LIMIT = 1024;
const STALE_MARK = ' ⚠️ (not refreshed after server save)';

/** Renders a `{ value, fresh }` reading, flagging data older than the server save. */
const reading = ({ value, fresh }) => `${escapeMarkdown(value)}${fresh ? '' : STALE_MARK}`;

export function formatKills(kills) {
  if (!kills) return 'Unavailable (API error)';
  if (kills.value === null) return 'No previous-day record supplied by API';
  return reading({ value: `${kills.value.toLocaleString('en-US')} kills`, fresh: kills.fresh });
}

export function formatCountdown(ms) {
  const hours = Math.max(0, Math.ceil(ms / 3_600_000));
  return `${Math.floor(hours / 24)}d ${hours % 24}h`;
}

export const formatTibiadrome = ({ number, resetDate, resetsAt }, now) =>
  `Rotation **#${number}** • Next reset **${formatDate(resetDate)}** (${formatCountdown(resetsAt - now.getTime())})`;

export function formatEvents(events, type) {
  if (!events.length) return type === 'active' ? 'No active events found' : 'No upcoming events found within 28 days';
  const lines = events.slice(0, MAX_EVENTS).map(e => {
    const when = type === 'active' ? `ends ${formatDate(e.end)} at server save` : `starts ${formatDate(e.start)}`;
    const description = e.description ? `\n  ${escapeMarkdown(e.description).slice(0, 90)}` : '';
    return `• **${escapeMarkdown(e.title)}** — ${when}${description}`;
  });
  if (events.length > MAX_EVENTS) lines.push(`…plus ${events.length - MAX_EVENTS} more`);
  return lines.join('\n').slice(0, FIELD_LIMIT);
}

export function buildPayload({ day, boosts, ichgahalKills, dreamCourts, tibiadrome, rashid, events }) {
  return {
    username: 'Tibia Daily',
    allowed_mentions: { parse: [] },
    embeds: [{
      title: `📅 Tibia Daily ${formatDate(day.date)}`,
      description: `Server day: ${formatDate(day.date)}`,
      color: 0x2a9d8f,
      fields: [
        { name: '🐉 Boosted Creature', value: reading(boosts.creature), inline: true },
        { name: '💀 Boosted Boss', value: reading(boosts.boss), inline: true },
        { name: '🧳 Rashid', value: rashid, inline: true },
        { name: '⚔️ Ichgahal — last day kills', value: formatKills(ichgahalKills), inline: true },
        { name: '🌙 Dream Courts', value: escapeMarkdown(dreamCourts), inline: true },
        { name: '🏟️ Tibiadrome', value: formatTibiadrome(tibiadrome, day.now) },
        { name: '🎉 Active Events', value: formatEvents(events.active, 'active') },
        // { name: '📅 Upcoming Events (28 days)', value: formatEvents(events.upcoming, 'upcoming') },
      ],
      timestamp: day.now.toISOString(),
    }],
  };
}

export async function postToDiscord(webhookUrl, payload) {
  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Discord HTTP ${res.status}: ${(await res.text()).slice(0, 180)}`);
}
