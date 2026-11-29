const USER_AGENT = 'Mozilla/5.0 (compatible; KandaDaily/3.0; +https://github.com)';
const TIMEOUT_MS = 18_000;

async function request(url, accept) {
  const res = await fetch(url, {
    headers: { Accept: accept, 'Cache-Control': 'no-cache', 'User-Agent': USER_AGENT },
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`${new URL(url).hostname} HTTP ${res.status}`);
  return res;
}

export const fetchText = async url => (await request(url, 'text/html,application/xhtml+xml')).text();
export const fetchJson = async url => (await request(url, 'application/json')).json();
export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

/** Runs `fn`, logging and returning `fallback` instead of throwing. */
export async function attempt(label, fn, fallback = null) {
  try { return await fn(); }
  catch (e) { console.warn(`[${label}] ${e.message}`); return fallback; }
}
