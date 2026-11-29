import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatTibiadrome } from '../src/discord.mjs';
import { eventsByStatus } from '../src/events.mjs';
import { dreamCourtsBoss, rashidCity, tibiadromeRotation } from '../src/rotations.mjs';
import { createServerDay, plusDays, serverSaveAt } from '../src/time.mjs';

const dayAt = iso => createServerDay(new Date(iso));

test('server save is 10:00 Europe/Warsaw in winter and summer', () => {
  assert.equal(new Date(serverSaveAt('2026-11-19')).toISOString(), '2026-11-19T09:00:00.000Z');
  assert.equal(new Date(serverSaveAt('2026-07-01')).toISOString(), '2026-07-01T08:00:00.000Z');
});

test('server day switches at 10:00 Europe/Warsaw (winter and summer), not at midnight', () => {
  // Winter (CET, UTC+1): server save is 09:00 UTC.
  assert.deepEqual(
    [dayAt('2026-11-29T08:59:59.999Z').date, dayAt('2026-11-29T08:59:59.999Z').weekday],
    ['2026-11-28', 'Saturday'],
  );
  assert.deepEqual(
    [dayAt('2026-11-29T09:00:00Z').date, dayAt('2026-11-29T09:00:00Z').weekday],
    ['2026-11-29', 'Sunday'],
  );
  // Just after midnight in Warsaw is still the previous server day.
  assert.equal(dayAt('2026-11-29T23:30:00Z').date, '2026-11-29');
  // Summer (CEST, UTC+2): server save is 08:00 UTC.
  assert.equal(dayAt('2027-07-01T07:59:59.999Z').date, '2027-06-30');
  assert.equal(dayAt('2027-07-01T08:00:00Z').date, '2027-07-01');
  assert.equal(plusDays('2026-11-19', 1), '2026-11-20');
});

test('Dream Courts boss rotates at every server save', () => {
  const bossAt = iso => dreamCourtsBoss(dayAt(iso).date);
  assert.equal(bossAt('2026-11-29T08:59:59.999Z'), 'Malofur Mangrinder');
  assert.equal(bossAt('2026-11-29T09:00:00Z'), 'Maxxenius');
  assert.equal(bossAt('2026-11-30T08:59:59.999Z'), 'Maxxenius');
  assert.equal(bossAt('2026-11-30T09:00:00Z'), 'Alptramun');
  assert.equal(dreamCourtsBoss('2026-12-01'), 'Izcandar the Banished');
  assert.equal(dreamCourtsBoss('2026-12-02'), 'Plagueroot');
  assert.equal(dreamCourtsBoss('2026-11-24'), 'Maxxenius');
});

test('Rashid moves at server save', () => {
  assert.equal(rashidCity(dayAt('2026-11-29T08:59:59.999Z').weekday), 'Edron');
  assert.equal(rashidCity(dayAt('2026-11-29T09:00:00Z').weekday), 'Carlin');
});

test('Tibiadrome rotation changes at the Wednesday server save', () => {
  const dromeAt = iso => formatTibiadrome(tibiadromeRotation(dayAt(iso).date), new Date(iso));
  assert.match(dromeAt('2026-11-25T08:59:59.999Z'), /#140\*\* • Next reset \*\*25 Nov 2026\*\* \(0d 1h\)/);
  assert.match(dromeAt('2026-11-25T09:00:00Z'), /#141\*\* • Next reset \*\*9 Dec 2026\*\* \(14d 0h\)/);
  // After the switch to summer time the reset is at 08:00 UTC.
  assert.match(dromeAt('2027-03-31T07:59:59.999Z'), /#149\*\* • Next reset \*\*31 Mar 2027\*\* \(0d 1h\)/);
  assert.match(dromeAt('2027-03-31T08:00:00Z'), /#150\*\* • Next reset \*\*14 Apr 2027\*\* \(14d 0h\)/);
});

test('events ending at today server save are not active', () => {
  const upcoming = { title: 'Double Experience and Skill', start: '2026-11-20', end: '2026-11-23' };
  const expired = { title: 'Example', start: '2026-11-18', end: '2026-11-19' };
  const { active, upcoming: next } = eventsByStatus([upcoming, expired], '2026-11-19');
  assert.equal(active.length, 0);
  assert.equal(next[0].title, upcoming.title);
});
