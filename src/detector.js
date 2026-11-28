/**
 * Pure detection logic. Compares a previous snapshot with a current one and
 * returns alert objects. Information only — an alert describes what moved,
 * never what to do about it.
 */

export function pctChange(prev, curr) {
  if (prev == null || curr == null || prev === 0) return null;
  return ((curr - prev) / prev) * 100;
}

/** Premium (+) / discount (-) of the tokenized price vs the underlying reference, in %. */
export function premiumPct(snapshot) {
  if (snapshot?.priceUsd == null || snapshot?.referenceUsd == null || snapshot.referenceUsd === 0) {
    return null;
  }
  return ((snapshot.priceUsd - snapshot.referenceUsd) / snapshot.referenceUsd) * 100;
}

export function detectMoves(prev, curr, thresholds) {
  const alerts = [];
  if (!curr) return alerts;
  const symbol = curr.symbol;

  const pricePct = prev ? pctChange(prev.priceUsd, curr.priceUsd) : null;
  if (pricePct != null && Math.abs(pricePct) >= thresholds.priceMovePct) {
    alerts.push({
      type: 'price_move',
      symbol,
      severity: Math.abs(pricePct) >= thresholds.priceMovePct * 2 ? 'high' : 'medium',
      detail: { pct: pricePct, from: prev.priceUsd, to: curr.priceUsd },
      at: curr.at,
    });
  }

  const liqPct = prev ? pctChange(prev.liquidityUsd, curr.liquidityUsd) : null;
  if (liqPct != null && liqPct <= -thresholds.liquidityDropPct) {
    alerts.push({
      type: 'liquidity_drop',
      symbol,
      severity: 'high',
      detail: { pct: liqPct, from: prev.liquidityUsd, to: curr.liquidityUsd },
      at: curr.at,
    });
  }

  if (
    prev?.volume24hUsd != null &&
    curr.volume24hUsd != null &&
    prev.volume24hUsd > 0 &&
    curr.volume24hUsd >= prev.volume24hUsd * thresholds.volumeSpikeMultiple
  ) {
    alerts.push({
      type: 'volume_spike',
      symbol,
      severity: 'medium',
      detail: {
        multiple: curr.volume24hUsd / prev.volume24hUsd,
        from: prev.volume24hUsd,
        to: curr.volume24hUsd,
      },
      at: curr.at,
    });
  }

  const premium = premiumPct(curr);
  const prevPremium = prev ? premiumPct(prev) : null;
  const wasInside = prevPremium == null || Math.abs(prevPremium) < thresholds.premiumBandPct;
  if (premium != null && Math.abs(premium) >= thresholds.premiumBandPct && wasInside) {
    alerts.push({
      type: premium > 0 ? 'premium' : 'discount',
      symbol,
      severity: 'medium',
      detail: { pct: premium, token: curr.priceUsd, reference: curr.referenceUsd },
      at: curr.at,
    });
  }

  return alerts;
}
