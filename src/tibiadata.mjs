import { URLS } from './config.mjs';
import { fetchJson, sleep } from './http.mjs';

/**
 * TibiaData sits behind a cache that can serve pre-server-save data for hours,
 * so the returned fetcher polls until the scrape timestamp is after `freshAfter`.
 * Resolves to `{ data, fresh }`; `fresh` is false if the wait budget ran out.
 */
export function createTibiaDataClient({
  freshAfter, maxWaitMs, retryMs, getJson = fetchJson, wait = sleep, clock = Date.now,
}) {
  const deadline = clock() + maxWaitMs;
  return async function fetchFresh(path) {
    for (;;) {
      const data = await getJson(`${URLS.tibiaData}${path}`);
      const fetchedAt = data.information?.timestamp;
      if (Date.parse(fetchedAt) >= freshAfter) return { data, fresh: true };
      if (clock() + retryMs > deadline) return { data, fresh: false };
      console.warn(`[${path}] data from ${fetchedAt} predates server save, retrying`);
      await wait(retryMs);
    }
  };
}
