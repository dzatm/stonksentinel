# StonkSentinel — Agentic Tokenized-Stock Watchdog

An autonomous, **information-only** agent that monitors tokenized stocks on
[Base](https://www.base.org), detects abnormal moves and liquidity risks, and
delivers plain-language alerts and a daily brief via Telegram.

**What it is not:** no trading, no custody, no order placement, no financial
advice, no predictions. It reads public data, explains what moved, and stops
there. Humans decide; the sentinel only watches.

Built for the **Base Stocks Maxxing Season** (Nov 5 – Dec 12, 2026),
**Agentic Stock Finance** track.

## How it works

```
watchlist ──▶ poll (DexScreener Base pairs + underlying reference quote)
          ──▶ detect (price move · liquidity drop · volume spike · premium/discount)
          ──▶ alert (Telegram, dry-run by default)
          ──▶ daily brief (once per UTC day)
```

- **Tokenized-stock data:** DexScreener's free public API, restricted to
  `chainId = base` pairs. Per-asset token contract address (config) or
  symbol resolution. Optional read-only ERC-20 metadata check via a public
  Base RPC (`eth_call` only — no wallet, no signing, ever).
- **Underlying reference:** Yahoo Finance public chart endpoint (no key),
  used for premium/discount checks of the token vs the listed stock.
- **Detection thresholds** (configurable): price move ≥ 5%, liquidity drop
  ≥ 25%, 24h volume spike ≥ 3×, premium/discount band ±3% (alerts fire on
  band *crossing*, not continuously).
- **Delivery:** Telegram Bot API. **Dry-run is ON by default** — messages are
  printed to stdout until you explicitly set `DRY_RUN=0` with a bot token and
  chat id.

## Quick start

Requires Node.js ≥ 18. Zero dependencies — nothing to install.

```bash
# 1. See it work with mock data (no credentials, no network writes):
npm run demo

# 2. One live poll (read-only public APIs, dry-run Telegram):
npm run once

# 3. Live poll + daily brief:
npm run brief

# 4. Run the agent loop (polls every POLL_SECONDS, brief once per UTC day):
npm start

# Tests:
npm test
```

## Configuration

Copy `.env.example` to `.env` (or export the variables) and fill in:

| Variable | Default | Meaning |
|---|---|---|
| `SOURCE` | `live` | `live` (public APIs) or `mock` (demo scenario) |
| `POLL_SECONDS` | `300` | Poll interval for the loop |
| `TELEGRAM_BOT_TOKEN` | — | Bot token from @BotFather (only needed to send) |
| `TELEGRAM_CHAT_ID` | — | Chat/channel id to post to |
| `DRY_RUN` | `1` | `1` = print only. Set `0` **and** provide token+chat to send |
| `BASE_RPC_URL` | `https://mainnet.base.org` | Public Base RPC for read-only metadata (use `https://sepolia.base.org` for testnet) |
| `STATE_FILE` | `data/state.json` | Where snapshots/alerts persist between polls |

**Watchlist** (`config/watchlist.json`): add the Base ERC-20 contract address
of each tokenized stock you want to watch in `tokenAddress`. If left empty,
the agent resolves the most liquid Base pair whose base-token symbol matches.
`referenceTicker` is the underlying listed stock (e.g. `aapl.us` or `AAPL`).

## Demo

`npm run demo` runs a two-poll mock scenario — calm baseline, then a market
shock — and prints the four alerts it fires (volume spike, liquidity drop,
price move, premium) plus a full sample daily brief. No credentials needed.

## Compliance posture

- Information and education only; every message carries a
  "not financial advice" disclaimer.
- No trading enablement for any user, in any jurisdiction — the agent cannot
  place orders, hold keys, or move funds. It never touches a wallet.
- No claims about underlying-stock rights (voting, dividends, ownership);
  the premium/discount check compares *prices*, nothing more.
- No implied endorsement by Base, Coinbase, or any issuer.

## Project layout

```
config/watchlist.json   assets + thresholds
src/config.js           env + watchlist loading
src/priceSource.js      DexScreener / Yahoo / Base RPC reads + MockSource
src/detector.js         pure move-detection logic
src/brief.js            alert + daily-brief formatting
src/telegram.js         Bot API delivery (dry-run default)
src/state.js            JSON state persistence
src/index.js            CLI + polling loop (--once / --brief / loop)
demo/                   mock scenario + runnable demo
test/                   node:test unit tests (detector, brief, telegram)
```

## License

MIT
