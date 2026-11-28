/**
 * Demo scenario: step 0 = calm baseline, step 1 = a "shock" poll
 * (NVDA jumps and trades at a premium, TSLA liquidity drains,
 * AAPL volume spikes, SPY stays calm).
 */
export const DEMO_SCENARIO = {
  AAPL: [
    { priceUsd: 232.1, liquidityUsd: 1_250_000, volume24hUsd: 180_000, referenceUsd: 231.8 },
    { priceUsd: 233.0, liquidityUsd: 1_210_000, volume24hUsd: 640_000, referenceUsd: 232.4 },
  ],
  TSLA: [
    { priceUsd: 248.5, liquidityUsd: 980_000, volume24hUsd: 210_000, referenceUsd: 247.9 },
    { priceUsd: 246.2, liquidityUsd: 610_000, volume24hUsd: 230_000, referenceUsd: 246.8 },
  ],
  NVDA: [
    { priceUsd: 131.4, liquidityUsd: 2_400_000, volume24hUsd: 520_000, referenceUsd: 131.1 },
    { priceUsd: 142.9, liquidityUsd: 2_350_000, volume24hUsd: 540_000, referenceUsd: 133.0 },
  ],
  SPY: [
    { priceUsd: 598.2, liquidityUsd: 3_100_000, volume24hUsd: 400_000, referenceUsd: 597.9 },
    { priceUsd: 598.6, liquidityUsd: 3_080_000, volume24hUsd: 405_000, referenceUsd: 598.1 },
  ],
  MSFT: [
    { priceUsd: 428.7, liquidityUsd: 1_600_000, volume24hUsd: 260_000, referenceUsd: 428.2 },
    { priceUsd: 429.1, liquidityUsd: 1_590_000, volume24hUsd: 255_000, referenceUsd: 428.6 },
  ],
};
