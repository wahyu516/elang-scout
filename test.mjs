import assert from 'node:assert';
import { buildMemo, buildBrief, memoText, briefText, SOLANA_MINT_RE } from './risk.mjs';

const now = new Date('2026-12-07T00:00:00Z');
const memo = buildMemo({
  token: { data: { attributes: { name: 'USD Coin', symbol: 'USDC', address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', price_usd: '1.0', fdv_usd: '100000000' } } },
  pools: { data: [{ attributes: { name: 'USDC / SOL', reserve_in_usd: '5000000', volume_usd: { h24: '1000000' }, price_change_percentage: { h24: '0.1' }, pool_created_at: '2024-01-01T00:00:00Z', transactions: { h24: { buys: 100, sells: 90 } } } }] },
  info: { data: { attributes: { gt_score: 79.2, holders: { count: 9684475, distribution_percentage: { top_10: '39.8509' } }, mint_authority: 'yes', freeze_authority: 'yes', is_honeypot: 'unknown' } } },
  holders: { data: { attributes: { holders: [{ rank: 1, percentage: '20.7173' }] } } },
  usdIdr: 16000, now,
});
assert.equal(memo.price_idr, 16000);
assert.equal(memo.gt_score, 79.2);
assert.equal(memo.top10_pct, 39.8509);
assert.equal(memo.largest_holder_pct, 20.7173);
// USDC-like: deep liquidity but top-10 39.9% + mint/freeze authority => SEDANG, explained.
assert.equal(memo.risk_level, 'SEDANG');
assert.ok(memoText(memo).includes('GT Score: 79/100'));

const thin = buildMemo({
  token: { data: { attributes: { price_usd: '0.001' } } },
  pools: { data: [{ attributes: { reserve_in_usd: '500', volume_usd: { h24: '9000' }, price_change_percentage: { h24: '80' }, pool_created_at: '2026-12-06T20:00:00Z' } }] },
  info: { data: { attributes: { gt_score: 12, holders: { count: 40, distribution_percentage: { top_10: '88' } }, is_honeypot: 'yes' } } },
  usdIdr: 16000, now,
});
assert.equal(thin.risk_level, 'TINGGI');
assert.ok(thin.flags.some(f => f.text.includes('honeypot')));

// Most active pool wins over inflated-reserve fake pools (live USDC check,
// 7 Dec 2026: max-reserve picked "GRAM / USDC" with $9.8B fake reserve).
const multi = buildMemo({ token: { data: { attributes: { price_usd: '1' } } }, pools: { data: [
  { attributes: { name: 'FAKE-DEEP', reserve_in_usd: '9800000000', volume_usd: { h24: '247339' }, price_change_percentage: { h24: '0' } } },
  { attributes: { name: 'MAIN', reserve_in_usd: '50000000', volume_usd: { h24: '90000000' }, price_change_percentage: { h24: '0' } } },
] }, usdIdr: 16000, now });
assert.equal(multi.pool_name, 'MAIN');

// Brief: null-reserve pools are dropped, never guessed through the filter.
const brief = buildBrief({ newPools: { data: [
  { attributes: { name: 'A / SOL', reserve_in_usd: null, volume_usd: { h24: '5' } } },
  { attributes: { name: 'B / SOL', reserve_in_usd: '50000', volume_usd: { h24: '9000' }, pool_created_at: '2026-12-07T00:00:00Z' } },
  { attributes: { name: 'C / SOL', reserve_in_usd: '200', volume_usd: { h24: '9' } } },
] }, now });
assert.equal(brief.scanned, 3);
assert.equal(brief.passed, 1);
assert.equal(brief.items[0].name, 'B / SOL');
assert.ok(briefText(brief).includes('B / SOL'));

assert.ok(SOLANA_MINT_RE.test('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'));
assert.ok(!SOLANA_MINT_RE.test('bukan-mint'));
console.log('test.mjs OK');
