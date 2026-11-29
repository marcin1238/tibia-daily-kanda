import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTibiaDataClient } from '../src/tibiadata.mjs';

const SERVER_SAVE = Date.parse('2026-11-29T09:00:00Z');
const response = timestamp => ({ information: { timestamp } });

function client(timestamps, maxWaitMs) {
  let clock = 0;
  const waits = [];
  const fetchFresh = createTibiaDataClient({
    freshAfter: SERVER_SAVE,
    maxWaitMs,
    retryMs: 300_000,
    getJson: async () => response(timestamps.shift()),
    wait: async ms => { waits.push(ms); clock += ms; },
    clock: () => clock,
  });
  return { fetchFresh, waits };
}

test('TibiaData client retries until data is newer than server save', async () => {
  const { fetchFresh, waits } = client(['2026-11-29T08:30:00Z', '2026-11-29T09:05:00Z'], 3_600_000);
  const result = await fetchFresh('/creatures');
  assert.equal(result.fresh, true);
  assert.equal(result.data.information.timestamp, '2026-11-29T09:05:00Z');
  assert.deepEqual(waits, [300_000]);
});

test('TibiaData client gives up with stale data after the wait budget', async () => {
  const { fetchFresh, waits } = client(Array(5).fill('2026-11-28T12:00:00Z'), 600_000);
  const result = await fetchFresh('/creatures');
  assert.equal(result.fresh, false);
  assert.equal(waits.length, 2);
});
