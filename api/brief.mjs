import { briefNewPools } from '../coingecko.mjs';
import { briefText } from '../risk.mjs';

export default async function handler(req, res) {
  const url = new URL(req.url, 'http://x');
  try {
    const min = Number(url.searchParams.get('min_reserve_usd')) || 10000;
    const brief = await briefNewPools(min);
    if (url.searchParams.get('format') === 'text') {
      res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
      return res.end(briefText(brief));
    }
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify(brief));
  } catch (e) {
    res.writeHead(e.status || 502, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: e.message }));
  }
}
