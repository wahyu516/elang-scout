import { keyConfigured } from '../coingecko.mjs';

export default function handler(req, res) {
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ ok: true, key_configured: keyConfigured() }));
}
