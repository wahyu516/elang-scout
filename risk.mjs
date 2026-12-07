// Pure risk-memo logic for Elang Scout (no network, unit-testable).
// Every number comes from CoinGecko API responses passed in; missing data
// stays null and is reported as "tidak tersedia" — never guessed.
export function num(v) { const n = Number(v); return Number.isFinite(n) ? n : null; }

export function buildMemo({ token, pools, info, holders, usdIdr, now = new Date() }) {
  const a = token?.data?.attributes ?? {};
  const ia = info?.data?.attributes ?? {};
  // Live check 7 Dec 2026: max-reserve picks fake pools with inflated reserve
  // (USDC -> "GRAM / USDC" $9.8B). The most active pool (24h volume) is the
  // real main market; its reserve is the meaningful liquidity number.
  const pool = (pools?.data ?? [])
    .map(p => p?.attributes ?? {})
    .sort((x, y) => (num(y.volume_usd?.h24) ?? -1) - (num(x.volume_usd?.h24) ?? -1)
      || (num(y.reserve_in_usd) ?? -1) - (num(x.reserve_in_usd) ?? -1))[0] ?? {};
  const priceUsd = num(a.price_usd);
  const reserveUsd = num(pool.reserve_in_usd);
  const volume24h = num(pool.volume_usd?.h24);
  const change24h = num(pool.price_change_percentage?.h24);
  const fdv = num(a.fdv_usd);
  const gtScore = num(ia.gt_score);
  const holderCount = num(ia.holders?.count);
  const top10Pct = num(ia.holders?.distribution_percentage?.top_10);
  const holderList = holders?.data?.attributes?.holders ?? [];
  const largestPct = holderList.length ? num(holderList[0].percentage) : null;
  const poolCreated = pool.pool_created_at ? new Date(pool.pool_created_at) : null;
  const poolAgeDays = poolCreated && !Number.isNaN(poolCreated)
    ? Math.max(0, (now - poolCreated) / 86400000) : null;
  const buys = num(pool.transactions?.h24?.buys);
  const sells = num(pool.transactions?.h24?.sells);
  const flags = [];
  if (reserveUsd === null) flags.push({ level: 'unknown', text: 'Likuiditas pool utama tidak tersedia dari CoinGecko.' });
  else if (reserveUsd < 10000) flags.push({ level: 'high', text: `Likuiditas sangat tipis (${fmtUsd(reserveUsd)}): slippage dan rug risk tinggi.` });
  else if (reserveUsd < 100000) flags.push({ level: 'medium', text: `Likuiditas tipis (${fmtUsd(reserveUsd)}): ukuran posisi harus sangat kecil.` });
  else flags.push({ level: 'low', text: `Likuiditas pool utama ${fmtUsd(reserveUsd)}.` });
  if (poolAgeDays !== null && poolAgeDays < 1) flags.push({ level: 'high', text: `Pool utama baru berumur ${poolAgeDays.toFixed(2)} hari: belum teruji, risiko rug/scam tinggi.` });
  else if (poolAgeDays !== null && poolAgeDays < 7) flags.push({ level: 'medium', text: `Pool utama berumur ${poolAgeDays.toFixed(1)} hari: masih sangat muda.` });
  if (top10Pct !== null && top10Pct > 50) flags.push({ level: 'high', text: `Top-10 holder menguasai ${top10Pct.toFixed(1)}% suplai: konsentrasi sangat tinggi, satu wallet bisa menjatuhkan harga.` });
  else if (top10Pct !== null && top10Pct > 30) flags.push({ level: 'medium', text: `Top-10 holder menguasai ${top10Pct.toFixed(1)}% suplai: konsentrasi cukup tinggi.` });
  else if (top10Pct !== null) flags.push({ level: 'low', text: `Top-10 holder ${top10Pct.toFixed(1)}% suplai.` });
  if (gtScore !== null && gtScore < 30) flags.push({ level: 'high', text: `GT Score CoinGecko rendah (${gtScore.toFixed(0)}/100).` });
  else if (gtScore !== null && gtScore < 60) flags.push({ level: 'medium', text: `GT Score CoinGecko sedang (${gtScore.toFixed(0)}/100).` });
  else if (gtScore !== null) flags.push({ level: 'low', text: `GT Score CoinGecko ${gtScore.toFixed(0)}/100.` });
  if (ia.is_honeypot === 'yes') flags.push({ level: 'high', text: 'CoinGecko menandai token ini honeypot.' });
  if (ia.mint_authority === 'yes' || ia.freeze_authority === 'yes')
    flags.push({ level: 'medium', text: `Mint/freeze authority masih aktif (mint: ${ia.mint_authority ?? '?'}, freeze: ${ia.freeze_authority ?? '?'}): penerbit bisa mencetak/membekukan token — normal untuk stablecoin resmi, berbahaya untuk memecoin.` });
  if (volume24h !== null && reserveUsd) {
    const ratio = volume24h / reserveUsd;
    if (ratio > 3) flags.push({ level: 'medium', text: `Volume 24j ${ratio.toFixed(1)}x likuiditas: aktivitas sangat panas, rawan wash trading/pump sesaat.` });
    else if (ratio < 0.05) flags.push({ level: 'medium', text: 'Volume 24j sangat rendah dibanding likuiditas: minat pasar lemah.' });
  }
  if (buys !== null && sells !== null && buys + sells > 20 && sells > buys * 2)
    flags.push({ level: 'medium', text: `Tekanan jual 24j dominan (${sells} sell vs ${buys} buy di pool utama).` });
  if (change24h !== null && Math.abs(change24h) > 50) flags.push({ level: 'high', text: `Harga bergerak ${change24h.toFixed(1)}% dalam 24 jam: volatilitas ekstrem.` });
  if (fdv && reserveUsd && fdv / reserveUsd > 100) flags.push({ level: 'medium', text: 'FDV >100x likuiditas: valuasi jauh di atas kedalaman pasar nyata.' });
  const score = flags.some(f => f.level === 'high') ? 'TINGGI' : flags.some(f => f.level === 'medium') ? 'SEDANG' : 'RENDAH (relatif)';
  return {
    name: a.name ?? ia.name ?? null, symbol: a.symbol ?? ia.symbol ?? null,
    address: a.address ?? ia.address ?? null,
    price_usd: priceUsd, price_idr: priceUsd !== null && usdIdr ? priceUsd * usdIdr : null,
    reserve_usd: reserveUsd, volume_24h_usd: volume24h, change_24h_pct: change24h, fdv_usd: fdv,
    pool_name: pool.name ?? null, pool_age_days: poolAgeDays,
    gt_score: gtScore, holder_count: holderCount, top10_pct: top10Pct, largest_holder_pct: largestPct,
    buys_24h: buys, sells_24h: sells,
    mint_authority: ia.mint_authority ?? null, freeze_authority: ia.freeze_authority ?? null,
    is_honeypot: ia.is_honeypot ?? null,
    risk_level: score, flags,
    source: 'CoinGecko API (onchain token + pools + info/GT Score + top holders, SOL/IDR)',
    fetched_at: now.toISOString(),
    disclaimer: 'Memo risiko read-only, bukan saran finansial. Verifikasi mint resmi sebelum transaksi apa pun.',
  };
}

// Brief harian: pool Solana baru yang lolos filter likuiditas minimum.
// Pool tanpa data reserve dibuang (tidak ditebak), bukan diloloskan.
export function buildBrief({ newPools, minReserveUsd = 10000, now = new Date() }) {
  const items = (newPools?.data ?? []).map(p => p?.attributes ?? {})
    .map(p => ({
      name: p.name ?? null, address: p.address ?? null,
      reserve_usd: num(p.reserve_in_usd), volume_24h_usd: num(p.volume_usd?.h24),
      change_24h_pct: num(p.price_change_percentage?.h24),
      pool_created_at: p.pool_created_at ?? null,
    }))
    .filter(p => p.reserve_usd !== null && p.reserve_usd >= minReserveUsd)
    .sort((x, y) => y.reserve_usd - x.reserve_usd).slice(0, 10);
  return {
    generated_at: now.toISOString(), min_reserve_usd: minReserveUsd,
    scanned: (newPools?.data ?? []).length, passed: items.length, items,
    source: 'CoinGecko API (onchain new pools, network solana)',
    disclaimer: 'Pool baru = risiko sangat tinggi. Brief ini filter awal, bukan rekomendasi beli.',
  };
}

export function memoText(m) {
  return [
    `🦅 Elang Scout — ${m.name ?? '?'} (${m.symbol ?? '?'})`,
    `Risiko: ${m.risk_level}`,
    `Harga: ${m.price_usd !== null ? '$' + m.price_usd : '-'}${m.price_idr ? ' ≈ Rp' + Math.round(m.price_idr).toLocaleString('id-ID') : ''}`,
    `Likuiditas pool utama: ${fmtUsd(m.reserve_usd)} (${m.pool_name ?? '-'})`,
    `Volume 24j: ${fmtUsd(m.volume_24h_usd)} · Perubahan 24j: ${m.change_24h_pct ?? '-'}%`,
    `GT Score: ${m.gt_score !== null ? m.gt_score.toFixed(0) + '/100' : '-'} · Holder: ${m.holder_count ?? '-'} · Top-10: ${m.top10_pct !== null ? m.top10_pct.toFixed(1) + '%' : '-'}`,
    ...m.flags.map(f => `• ${f.text}`),
    `Sumber: ${m.source} · ${m.fetched_at}`,
    m.disclaimer,
  ].join('\n');
}

export function briefText(b) {
  return [
    `🦅 Elang Scout — Brief pool baru Solana (${b.generated_at})`,
    `Dipindai ${b.scanned} pool baru, lolos filter likuiditas ≥ ${fmtUsd(b.min_reserve_usd)}: ${b.passed}`,
    ...b.items.map((p, i) => `${i + 1}. ${p.name ?? '?'} — likuiditas ${fmtUsd(p.reserve_usd)}, volume 24j ${fmtUsd(p.volume_24h_usd)}, dibuat ${p.pool_created_at ?? '-'}`),
    `Sumber: ${b.source}`,
    b.disclaimer,
  ].join('\n');
}

export function fmtUsd(n) { return n === null || n === undefined ? 'tidak tersedia' : '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
export const SOLANA_MINT_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
