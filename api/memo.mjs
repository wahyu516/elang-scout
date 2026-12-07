import { memoForMint } from '../coingecko.mjs';
import { memoText } from '../risk.mjs';

export default async function handler(req, res) {
  const url = new URL(req.url, 'http://x');
  try {
    const memo = await memoForMint(url.searchParams.get('mint') || '');
    if (url.searchParams.get('format') === 'text') {
      res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
      return res.end(memoText(memo));
    }
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify(memo));
  } catch (e) {
    res.writeHead(e.status || 502, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: e.message }));
  }
}
