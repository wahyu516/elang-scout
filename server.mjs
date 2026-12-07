// Elang Scout — local server (same handlers Vercel runs from /api).
// CoinGecko Analyst key stays server-side in COINGECKO_API_KEY env only.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import memoHandler from './api/memo.mjs';
import briefHandler from './api/brief.mjs';
import healthHandler from './api/health.mjs';

const PORT = process.env.PORT || 8787;
const page = await readFile(new URL('./public/index.html', import.meta.url), 'utf8');

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(page); }
  if (url.pathname === '/api/memo') return memoHandler(req, res);
  if (url.pathname === '/api/brief') return briefHandler(req, res);
  if (url.pathname === '/api/health' || url.pathname === '/health') return healthHandler(req, res);
  res.writeHead(404); res.end('not found');
});
if (import.meta.url === `file://${process.argv[1]}`)
  server.listen(PORT, () => console.log(`Elang Scout http://localhost:${PORT}`));
export default server;
