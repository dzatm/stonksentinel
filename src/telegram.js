/**
 * Telegram delivery via the Bot API.
 * Dry-run is the default: messages are printed, not sent, unless
 * DRY_RUN=0 and both TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID are set.
 */

export async function sendTelegram(text, { botToken, chatId, dryRun }, fetchImpl = fetch) {
  if (dryRun || !botToken || !chatId) {
    console.log(`[DRY-RUN telegram]\n${text}\n`);
    return { sent: false, dryRun: true };
  }
  const res = await fetchImpl(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.ok === false) {
    throw new Error(`Telegram sendMessage failed: HTTP ${res.status} ${json.description ?? ''}`.trim());
  }
  return { sent: true, dryRun: false, messageId: json.result?.message_id ?? null };
}
