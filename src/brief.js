/**
 * Plain-language formatting for alerts and the daily brief.
 * Every message carries the information-only disclaimer. No buy/sell
 * language, no predictions, no advice — the agent reports, humans decide.
 */

export const DISCLAIMER =
  'Information only — not financial advice. StonkSentinel does not trade, hold funds, or recommend any action.';

function fmtUsd(n) {
  if (n == null || !Number.isFinite(n)) return 'n/a';
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (Math.abs(n) >= 1_000) return `$${(n / 1_000).toFixed(1)}k`;
  return `$${n.toFixed(2)}`;
}

function fmtPct(n) {
  if (n == null || !Number.isFinite(n)) return 'n/a';
  return `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`;
}

export function formatAlert(alert) {
  const d = alert.detail;
  let line;
  switch (alert.type) {
    case 'price_move':
      line = `📈 ${alert.symbol} moved ${fmtPct(d.pct)} (${fmtUsd(d.from)} → ${fmtUsd(d.to)})`;
      break;
    case 'liquidity_drop':
      line = `💧 ${alert.symbol} liquidity dropped ${fmtPct(d.pct)} (${fmtUsd(d.from)} → ${fmtUsd(d.to)}) — thinner markets can mean wider spreads`;
      break;
    case 'volume_spike':
      line = `🔊 ${alert.symbol} 24h volume spiked ${d.multiple.toFixed(1)}× (${fmtUsd(d.from)} → ${fmtUsd(d.to)})`;
      break;
    case 'premium':
      line = `⚖️ ${alert.symbol} trades at a ${fmtPct(d.pct)} premium to its underlying reference (${fmtUsd(d.token)} vs ${fmtUsd(d.reference)})`;
      break;
    case 'discount':
      line = `⚖️ ${alert.symbol} trades at a ${fmtPct(d.pct)} discount to its underlying reference (${fmtUsd(d.token)} vs ${fmtUsd(d.reference)})`;
      break;
    default:
      line = `${alert.symbol}: ${alert.type}`;
  }
  return `${line}\n${DISCLAIMER}`;
}

export function formatDailyBrief(snapshots, alerts, { date = new Date() } = {}) {
  const lines = [];
  lines.push(`🗞️ StonkSentinel Daily Brief — ${date.toISOString().slice(0, 10)}`);
  lines.push('');
  lines.push('Watchlist snapshot (tokenized stocks on Base):');
  for (const s of snapshots) {
    const premium =
      s.priceUsd != null && s.referenceUsd != null && s.referenceUsd !== 0
        ? ((s.priceUsd - s.referenceUsd) / s.referenceUsd) * 100
        : null;
    lines.push(
      `• ${s.symbol} — token ${fmtUsd(s.priceUsd)} · underlying ${fmtUsd(s.referenceUsd)}` +
        (premium != null ? ` · ${fmtPct(premium)} vs underlying` : '') +
        ` · liquidity ${fmtUsd(s.liquidityUsd)} · 24h vol ${fmtUsd(s.volume24hUsd)}`,
    );
  }
  lines.push('');
  if (alerts.length === 0) {
    lines.push('No abnormal moves detected in the last window. All quiet on the watchlist.');
  } else {
    lines.push(`Notable moves (${alerts.length}):`);
    for (const a of alerts) {
      lines.push(`• ${formatAlert(a).split('\n')[0]}`);
    }
  }
  lines.push('');
  lines.push(DISCLAIMER);
  return lines.join('\n');
}
