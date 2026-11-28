import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

export async function loadWatchlist(file = path.join(root, 'config', 'watchlist.json')) {
  const raw = await readFile(file, 'utf8');
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed.assets) || parsed.assets.length === 0) {
    throw new Error(`watchlist at ${file} has no assets`);
  }
  return {
    chain: parsed.chain ?? 'base',
    assets: parsed.assets,
    thresholds: {
      priceMovePct: 5,
      liquidityDropPct: 25,
      volumeSpikeMultiple: 3,
      premiumBandPct: 3,
      ...(parsed.thresholds ?? {}),
    },
  };
}

export function loadEnv(env = process.env) {
  return {
    source: (env.SOURCE ?? 'live').toLowerCase(), // 'live' | 'mock'
    pollSeconds: Number(env.POLL_SECONDS ?? 300),
    telegramBotToken: env.TELEGRAM_BOT_TOKEN ?? '',
    telegramChatId: env.TELEGRAM_CHAT_ID ?? '',
    // Dry-run is ON by default: nothing is sent unless DRY_RUN=0 AND a token+chat are set.
    dryRun: env.DRY_RUN !== '0',
    baseRpcUrl: env.BASE_RPC_URL ?? 'https://mainnet.base.org',
    stateFile: env.STATE_FILE ?? path.join(root, 'data', 'state.json'),
  };
}
