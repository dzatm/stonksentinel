#!/usr/bin/env node
/**
 * Demo: baseline poll -> shock poll -> alerts -> daily brief.
 * Uses mock data and dry-run Telegram (prints instead of sending),
 * so it runs anywhere with zero credentials.
 *
 *   node demo/demo.js
 */
import { loadWatchlist } from '../src/config.js';
import { MockSource } from '../src/priceSource.js';
import { pollOnce } from '../src/index.js';
import { formatDailyBrief } from '../src/brief.js';
import { sendTelegram } from '../src/telegram.js';
import { DEMO_SCENARIO } from './scenario.js';

const watchlist = await loadWatchlist();
const source = new MockSource(DEMO_SCENARIO);
const telegram = { botToken: '', chatId: '', dryRun: true };
const state = { snapshots: {}, lastBriefDate: null, recentAlerts: [] };

console.log('=== StonkSentinel demo (mock data, dry-run) ===\n');
console.log('--- Poll 1: baseline ---');
const first = await pollOnce({ watchlist, source, state, telegram, env: null });
console.log(`baseline stored for ${first.snapshots.length} assets, ${first.alerts.length} alert(s)\n`);

source.advance();
console.log('--- Poll 2: market shock ---');
const second = await pollOnce({ watchlist, source, state, telegram, env: null });
console.log(`${second.alerts.length} alert(s) fired (printed above as dry-run Telegram messages)\n`);

console.log('--- Daily brief ---');
const brief = formatDailyBrief(second.snapshots, second.alerts);
await sendTelegram(brief, telegram);
console.log('=== demo complete ===');
