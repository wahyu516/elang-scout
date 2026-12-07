# 🦅 Elang Scout

**Bahasa Indonesia risk-memo agent for Solana tokens, powered by the CoinGecko API.**
Paste a Solana mint → get a grounded risk memo in Indonesian: price in USD **and
Rupiah (IDR)**, main-pool liquidity, GT Score, holder concentration, pool age,
buy/sell pressure — every number labelled with its source and timestamp.
Read-only: no trading, no wallet connect, no private keys.

Built 7 Dec 2026 for the Superteam × CoinGecko *Long Tail* hackathon
(AI Agents track) by Wahyu ([@wahyu516](https://superteam.fun/earn/t/wahyu516)),
an Indonesian airdrop farmer who runs a public Telegram channel for retail
hunters. Elang Scout is the tool he wished existed before aping a new pool:
the memo is one click from being pasted into Telegram (`?format=text`).

## What it does

1. **Risk memo** (`/api/memo?mint=<mint>`) — rule-based, transparent flags
   (no LLM inventing numbers): thin liquidity, young pool, top-10 holder
   concentration, low GT Score, honeypot flag, active mint/freeze authority
   (with the stablecoin caveat spelled out), volume/liquidity extremes,
   sell pressure, extreme 24h moves, FDV vs. real market depth.
2. **New-pool brief** (`/api/brief`) — scans Solana new pools and keeps only
   those passing a minimum-liquidity filter. Pools with missing reserve data
   are dropped, never guessed through.
3. **Telegram-ready text** (`?format=text` on both) + a browser watchlist,
   so a memo can be shared to a channel in seconds.

A live-data lesson baked in: the main pool is chosen by **24h volume**, not by
reserve — max-reserve selection picked a fake "GRAM / USDC" pool claiming
$9.8B reserve for USDC (verified live, 7 Dec 2026). The most active pool
(SOL/USDC, ~$14M) is the real market.

## How CoinGecko API is used

All calls are server-side; the Analyst key lives only in the
`COINGECKO_API_KEY` environment variable and is never committed or sent to
the browser. Responses are cached 60s.

| Endpoint | Used for |
|---|---|
| `GET /onchain/networks/solana/tokens/{mint}` | price, FDV |
| `GET /onchain/networks/solana/tokens/{mint}/pools` | main-pool liquidity, volume, age, buys/sells |
| `GET /onchain/networks/solana/tokens/{mint}/info` | GT Score, holder count + top-10 distribution, mint/freeze authority, honeypot |
| `GET /onchain/networks/solana/tokens/{mint}/top_holders` | largest-holder % (Analyst) |
| `GET /onchain/networks/solana/new_pools` | daily new-pool brief |
| `GET /simple/price?ids=solana&vs_currencies=usd,idr` | USD→IDR denomination |

Missing/failed enrichment data stays `null` and is shown as
"data tidak tersedia" (not available) — never fabricated.

## How Solana is used

- Input is a Solana token mint; all onchain data is network `solana`.
- The brief scouts new Solana pools; the watchlist tracks Solana mints.
- Deliberately read-only: no signing, no swaps, no custody — safe for
  beginners to check a token before touching a DEX.

## Setup

Requires Node ≥ 18. No dependencies to install.

```bash
export COINGECKO_API_KEY=your_key_here   # server env only, see .env.example
npm test                                 # unit tests (offline)
npm start                                # http://localhost:8787
```

Try it: open `http://localhost:8787/?mint=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`
(USDC) or press **Brief pool baru Solana**.

Deploy (Vercel): import this repo, set `COINGECKO_API_KEY` in project
environment variables (Production), deploy. `/api/*` run as Node functions,
`public/index.html` is the dashboard.

## Demo

- Live app: https://elang-scout.vercel.app/
- Video demo (60s): [media/elang-scout-demo.mp4](media/elang-scout-demo.mp4)

## Screenshots

![USDC risk memo](media/screenshot-usdc.png)

![New-pool brief](media/screenshot-brief.png)

## Limitations (honest)

- Watchlist is browser-local; alerts/Telegram bot push are roadmap, the
  copy-to-Telegram text works today.
- Risk levels are transparent heuristics over CoinGecko data, not financial
  advice and not a guarantee a token is safe.

Data by CoinGecko API. MIT licensed.
