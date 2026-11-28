import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatAlert, formatDailyBrief, DISCLAIMER } from '../src/brief.js';

test('alert text carries disclaimer and no advice language', () => {
  const text = formatAlert({
    type: 'price_move',
    symbol: 'NVDA',
    severity: 'medium',
    detail: { pct: 8.7, from: 131.4, to: 142.9 },
    at: '2026-11-28T00:00:00Z',
  });
  assert.ok(text.includes('NVDA'));
  assert.ok(text.includes('+8.7%'));
  assert.ok(text.includes(DISCLAIMER));
  assert.ok(!/\b(buy|sell|should|recommend)\b/i.test(text.replace(DISCLAIMER, '')));
});

test('daily brief lists assets, notable moves, and disclaimer', () => {
  const snapshots = [
    { symbol: 'AAPL', priceUsd: 232.1, referenceUsd: 231.8, liquidityUsd: 1_250_000, volume24hUsd: 180_000 },
    { symbol: 'SPY', priceUsd: null, referenceUsd: null, liquidityUsd: null, volume24hUsd: null },
  ];
  const alerts = [
    { type: 'volume_spike', symbol: 'AAPL', severity: 'medium', detail: { multiple: 3.6, from: 180_000, to: 640_000 }, at: 'x' },
  ];
  const brief = formatDailyBrief(snapshots, alerts, { date: new Date('2026-11-28T00:00:00Z') });
  assert.ok(brief.includes('StonkSentinel Daily Brief — 2026-11-28'));
  assert.ok(brief.includes('AAPL'));
  assert.ok(brief.includes('SPY — token n/a'));
  assert.ok(brief.includes('Notable moves (1)'));
  assert.ok(brief.endsWith(DISCLAIMER));
});

test('quiet brief says so explicitly', () => {
  const brief = formatDailyBrief([], [], { date: new Date('2026-11-28T00:00:00Z') });
  assert.ok(brief.includes('No abnormal moves detected'));
});
