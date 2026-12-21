import { setTimeout as sleep } from 'node:timers/promises';

export class PingError extends Error {}

export async function ping(input, wait = sleep) {
  // Resolve the dashboard short link locally. Never forward a token through redirects.
  const match = /^https:\/\/(?:hc\.upwatchly\.com|api\.upwatchly\.com\/public\/healthchecks)\/([a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})\/ping$/i.exec(input?.trim());
  if (!match) throw new PingError('Provide the HTTPS ping-url from your Upwatchly healthcheck.');
  const url = 'https://api.upwatchly.com/public/healthchecks/' + match[1] + '/ping';

  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await wait(500 * attempt);
    let response;
    try {
      response = await fetch(url, {
        method: 'GET', redirect: 'manual', signal: AbortSignal.timeout(10000), cache: 'no-store',
      });
    } catch {
      if (attempt < 2) continue;
      throw new PingError('Could not reach Upwatchly after three attempts.');
    }
    if (response.ok) {
      const result = await response.json().catch(() => null);
      if (result?.ok === true) return;
      throw new PingError('Upwatchly did not confirm the ping.');
    }
    await response.body?.cancel();
    if (response.status >= 500 && attempt < 2) continue;
    throw new PingError(`Upwatchly rejected the ping (HTTP ${response.status}).`);
  }
}
