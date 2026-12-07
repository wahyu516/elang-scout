// CoinGecko client for Elang Scout. The Analyst key lives ONLY in the
// server environment (COINGECKO_API_KEY) — never in browser code or git.
import { buildMemo, buildBrief, SOLANA_MINT_RE } from './risk.mjs';

const BASE = process.env.COINGECKO_API_BASE || 'https://pro-api.coingecko.com/api/v3';
export const keyConfigured = () => !!process.env.COINGECKO_API_KEY;

const cache = new Map(); // path -> {at, data}; 60s TTL keeps demo snappy + polite
async function cg(path) {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < 60000) return hit.data;
  const r = await fetch(BASE + path, {
    headers: { 'x-cg-pro-api-key': process.env.COINGECKO_API_KEY, accept: 'application/json' },
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw Object.assign(new Error(`CoinGecko ${r.status} untuk ${path.split('?')[0]}`), { status: 502 });
  const data = await r.json();
  cache.set(path, { at: Date.now(), data });
  return data;
}
const optional = p => p.catch(() => null); // info/holders enrich; absence stays honest null

export async function memoForMint(mint) {
  if (!SOLANA_MINT_RE.test(mint ?? ''))
    throw Object.assign(new Error('Alamat mint Solana tidak valid.'), { status: 400 });
  if (!keyConfigured())
    throw Object.assign(new Error('COINGECKO_API_KEY belum diatur di env server.'), { status: 503 });
  const [token, pools, info, holders, sol] = await Promise.all([
    cg(`/onchain/networks/solana/tokens/${mint}`),
    cg(`/onchain/networks/solana/tokens/${mint}/pools?page=1`),
    optional(cg(`/onchain/networks/solana/tokens/${mint}/info`)),
    optional(cg(`/onchain/networks/solana/tokens/${mint}/top_holders`)),
    optional(cg(`/simple/price?ids=solana&vs_currencies=usd,idr`)),
  ]);
  const usdIdr = sol?.solana?.idr && sol?.solana?.usd ? sol.solana.idr / sol.solana.usd : null;
  return buildMemo({ token, pools, info, holders, usdIdr });
}

export async function briefNewPools(minReserveUsd = 10000) {
  if (!keyConfigured())
    throw Object.assign(new Error('COINGECKO_API_KEY belum diatur di env server.'), { status: 503 });
  const newPools = await cg('/onchain/networks/solana/new_pools?page=1');
  return buildBrief({ newPools, minReserveUsd });
}
