#!/usr/bin/env node
/**
 * StonkSentinel — information-only watchdog agent for tokenized stocks on Base.
 *
 * Usage:
 *   node src/index.js            run the polling loop
 *   node src/index.js --once     one poll: fetch, detect, alert
 *   node src/index.js --brief    one poll + emit the daily brief
 *
 * Env: SOURCE=live|mock, POLL_SECONDS, TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID,
 *      DRY_RUN (default 1 = print only; set 0 to actually send), BASE_RPC_URL.
 * No wallet is used at any point. All network access is public read-only.
 */
import { loadWatchlist, loadEnv } from './config.js';
import { LiveSource, MockSource } from './priceSource.js';
import { detectMoves } from './detector.js';
import { formatAlert, formatDailyBrief } from './brief.js';
import { sendTelegram } from './telegram.js';
import { loadState, saveState } from './state.js';
import { DEMO_SCENARIO } from '../demo/scenario.js';

export async function pollOnce({ watchlist, source, state, telegram, env }) {
  const snapshots = [];
  const alerts = [];
  for (const asset of watchlist.assets) {
    const snap = await source.snapshot(asset);
    snapshots.push(snap);
    const prev = state.snapshots[asset.symbol] ?? null;
    const found = detectMoves(prev, snap, watchlist.thresholds);
    alerts.push(...found);
    state.snapshots[asset.symbol] = snap;
  }
  for (const alert of alerts) {
    await sendTelegram(formatAlert(alert), telegram);
  }
  state.recentAlerts = [...state.recentAlerts, ...alerts].slice(-50);
  if (env) await saveState(env.stateFile, state);
  return { snapshots, alerts };
}

export async function emitBrief({ watchlist, source, state, telegram, env }) {
  const { snapshots, alerts } = await pollOnce({ watchlist, source, state, telegram, env });
  const brief = formatDailyBrief(snapshots, alerts);
  await sendTelegram(brief, telegram);
  state.lastBriefDate = new Date().toISOString().slice(0, 10);
  if (env) await saveState(env.stateFile, state);
  return brief;
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const env = loadEnv();
  const watchlist = await loadWatchlist();
  const source =
    env.source === 'mock'
      ? new MockSource(DEMO_SCENARIO)
      : new LiveSource({ chain: watchlist.chain, rpcUrl: env.baseRpcUrl });
  const state = await loadState(env.stateFile);
  const telegram = {
    botToken: env.telegramBotToken,
    chatId: env.telegramChatId,
    dryRun: env.dryRun,
  };

  console.log(
    `StonkSentinel starting — source=${source.kind} chain=${watchlist.chain} ` +
      `assets=${watchlist.assets.length} dryRun=${telegram.dryRun}`,
  );

  if (args.has('--brief')) {
    await emitBrief({ watchlist, source, state, telegram, env });
    return;
  }
  if (args.has('--once')) {
    const { alerts } = await pollOnce({ watchlist, source, state, telegram, env });
    console.log(`poll complete: ${alerts.length} alert(s)`);
    return;
  }

  // Polling loop. Emits the daily brief once per UTC day.
  for (;;) {
    try {
      const { alerts } = await pollOnce({ watchlist, source, state, telegram, env });
      console.log(`[${new Date().toISOString()}] poll ok, ${alerts.length} alert(s)`);
      const today = new Date().toISOString().slice(0, 10);
      if (state.lastBriefDate !== today) {
        const brief = formatDailyBrief(
          Object.values(state.snapshots),
          state.recentAlerts.slice(-10),
        );
        await sendTelegram(brief, telegram);
        state.lastBriefDate = today;
        await saveState(env.stateFile, state);
      }
    } catch (err) {
      console.error(`poll failed: ${err.message}`);
    }
    await new Promise((r) => setTimeout(r, env.pollSeconds * 1000));
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
