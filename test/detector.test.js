import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectMoves, pctChange, premiumPct } from '../src/detector.js';

const T = { priceMovePct: 5, liquidityDropPct: 25, volumeSpikeMultiple: 3, premiumBandPct: 3 };
const snap = (over) => ({
  symbol: 'NVDA',
  priceUsd: 100,
  liquidityUsd: 1_000_000,
  volume24hUsd: 100_000,
  referenceUsd: 100,
  at: '2026-11-28T00:00:00Z',
  ...over,
});

test('pctChange handles nulls and zero', () => {
  assert.equal(pctChange(null, 5), null);
  assert.equal(pctChange(0, 5), null);
  assert.equal(pctChange(100, 110), 10);
});

test('premiumPct computes vs reference', () => {
  assert.equal(premiumPct(snap({ priceUsd: 103, referenceUsd: 100 })), 3);
  assert.equal(premiumPct(snap({ referenceUsd: null })), null);
});

test('no previous snapshot -> only premium/discount can fire', () => {
  const alerts = detectMoves(null, snap({ priceUsd: 110, referenceUsd: 100 }), T);
  assert.deepEqual(alerts.map((a) => a.type), ['premium']);
});

test('price move beyond threshold fires; small move does not', () => {
  // Reference moves with the token so only the price-move rule is exercised.
  assert.equal(detectMoves(snap({}), snap({ priceUsd: 104, referenceUsd: 104 }), T).length, 0);
  const alerts = detectMoves(snap({}), snap({ priceUsd: 106, referenceUsd: 106 }), T);
  assert.deepEqual(alerts.map((a) => a.type), ['price_move']);
});

test('liquidity drop fires at threshold', () => {
  const alerts = detectMoves(snap({}), snap({ liquidityUsd: 700_000 }), T);
  assert.deepEqual(alerts.map((a) => a.type), ['liquidity_drop']);
  assert.equal(alerts[0].severity, 'high');
});

test('volume spike fires at multiple', () => {
  const alerts = detectMoves(snap({}), snap({ volume24hUsd: 350_000 }), T);
  assert.deepEqual(alerts.map((a) => a.type), ['volume_spike']);
});

test('premium alert only on band crossing, not while already outside', () => {
  const inside = snap({ priceUsd: 101, referenceUsd: 100 });
  const outside = snap({ priceUsd: 105, referenceUsd: 100 });
  const stillOutside = snap({ priceUsd: 106, referenceUsd: 100 });
  assert.deepEqual(
    detectMoves(inside, outside, T).map((a) => a.type),
    ['premium'],
  );
  const second = detectMoves(outside, stillOutside, T);
  assert.ok(!second.some((a) => a.type === 'premium'));
});

test('discount fires below band', () => {
  const alerts = detectMoves(snap({}), snap({ priceUsd: 95, referenceUsd: 100 }), T);
  assert.ok(alerts.some((a) => a.type === 'discount'));
});
