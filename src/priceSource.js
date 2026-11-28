/**
 * Price sources for StonkSentinel. Everything here is a public, read-only
 * HTTP/RPC read. No wallet, no signing, no trading — ever.
 *
 * A "snapshot" is: { symbol, name, priceUsd, liquidityUsd, volume24hUsd,
 * referenceUsd, source, at } where any field may be null when unavailable.
 */

const DEXSCREENER = 'https://api.dexscreener.com/latest/dex';

async function fetchJson(url) {
  const res = await fetch(url, { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`GET ${url} -> HTTP ${res.status}`);
  return res.json();
}

function pickBasePair(pairs, chain) {
  const onChain = (pairs ?? []).filter((p) => p.chainId === chain);
  if (onChain.length === 0) return null;
  return onChain.sort(
    (a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0),
  )[0];
}

/** Tokenized-stock price/liquidity/volume from DexScreener's free public API. */
export async function fetchTokenSnapshot(asset, chain = 'base') {
  let pair = null;
  if (asset.tokenAddress) {
    const data = await fetchJson(`${DEXSCREENER}/tokens/${asset.tokenAddress}`);
    pair = pickBasePair(data.pairs, chain);
  } else {
    const data = await fetchJson(
      `${DEXSCREENER}/search?q=${encodeURIComponent(asset.symbol)}`,
    );
    const matching = (data.pairs ?? []).filter(
      (p) => p.baseToken?.symbol?.toUpperCase() === asset.symbol.toUpperCase(),
    );
    pair = pickBasePair(matching, chain);
  }
  if (!pair) return null;
  return {
    priceUsd: pair.priceUsd ? Number(pair.priceUsd) : null,
    liquidityUsd: pair.liquidity?.usd ?? null,
    volume24hUsd: pair.volume?.h24 ?? null,
    pairAddress: pair.pairAddress ?? null,
    dex: pair.dexId ?? null,
  };
}

/**
 * Underlying listed-stock reference price from Yahoo Finance's public chart
 * endpoint (no key required). Accepts Stooq-style tickers ("aapl.us") or
 * plain tickers ("AAPL") and normalizes to Yahoo's symbol.
 */
export async function fetchReferencePrice(referenceTicker) {
  if (!referenceTicker) return null;
  const symbol = referenceTicker.replace(/\.us$/i, '').toUpperCase();
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=5d`;
  const res = await fetch(url, {
    headers: {
      'user-agent':
        'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36',
      accept: 'application/json',
    },
  });
  if (!res.ok) throw new Error(`GET ${url} -> HTTP ${res.status}`);
  const json = await res.json();
  const price = json?.chart?.result?.[0]?.meta?.regularMarketPrice;
  return Number.isFinite(price) ? price : null;
}

/**
 * Read-only ERC-20 metadata via a public Base RPC (eth_call name/symbol).
 * Proves the token exists on Base; never signs or sends anything.
 */
export async function fetchTokenMetadata(tokenAddress, rpcUrl) {
  if (!tokenAddress) return null;
  const call = async (data) => {
    const res = await fetch(rpcUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'eth_call',
        params: [{ to: tokenAddress, data }, 'latest'],
      }),
    });
    if (!res.ok) throw new Error(`RPC HTTP ${res.status}`);
    const json = await res.json();
    if (json.error) throw new Error(`RPC error: ${json.error.message}`);
    return json.result;
  };
  const decodeString = (hex) => {
    if (!hex || hex === '0x') return null;
    try {
      const bytes = Buffer.from(hex.slice(2), 'hex');
      // ABI string: 32-byte offset, 32-byte length, then UTF-8 bytes.
      const len = Number(bytes.readBigUInt64BE(56));
      return bytes.subarray(64, 64 + len).toString('utf8');
    } catch {
      return null;
    }
  };
  const [nameHex, symbolHex] = await Promise.all([
    call('0x06fdde03'), // name()
    call('0x95d89b41'), // symbol()
  ]);
  return { name: decodeString(nameHex), symbol: decodeString(symbolHex) };
}

export class LiveSource {
  constructor({ chain = 'base', rpcUrl = 'https://mainnet.base.org' } = {}) {
    this.chain = chain;
    this.rpcUrl = rpcUrl;
    this.kind = 'live';
  }

  async snapshot(asset) {
    const base = {
      symbol: asset.symbol,
      name: asset.name ?? asset.symbol,
      priceUsd: null,
      liquidityUsd: null,
      volume24hUsd: null,
      referenceUsd: null,
      source: 'live',
      at: new Date().toISOString(),
    };
    try {
      const token = await fetchTokenSnapshot(asset, this.chain);
      if (token) Object.assign(base, token);
    } catch (err) {
      base.error = `token: ${err.message}`;
    }
    try {
      base.referenceUsd = await fetchReferencePrice(asset.referenceTicker);
    } catch (err) {
      base.error = `${base.error ? base.error + '; ' : ''}reference: ${err.message}`;
    }
    return base;
  }
}

/**
 * Deterministic mock source for the demo and tests. Each call to snapshot()
 * advances an internal step so demos can show a baseline poll followed by a
 * "shock" poll (price jump, liquidity drain, volume spike).
 */
export class MockSource {
  constructor(scenario) {
    this.scenario = scenario;
    this.step = 0;
    this.kind = 'mock';
  }

  async snapshot(asset) {
    const steps = this.scenario[asset.symbol] ?? [{}];
    const data = steps[Math.min(this.step, steps.length - 1)];
    return {
      symbol: asset.symbol,
      name: asset.name ?? asset.symbol,
      priceUsd: data.priceUsd ?? null,
      liquidityUsd: data.liquidityUsd ?? null,
      volume24hUsd: data.volume24hUsd ?? null,
      referenceUsd: data.referenceUsd ?? null,
      source: 'mock',
      at: new Date().toISOString(),
    };
  }

  advance() {
    this.step += 1;
  }
}
