import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sendTelegram } from '../src/telegram.js';

test('dry-run never calls the network', async () => {
  let called = false;
  const fakeFetch = async () => {
    called = true;
    throw new Error('should not be called');
  };
  const res = await sendTelegram('hello', { botToken: 'x', chatId: 'y', dryRun: true }, fakeFetch);
  assert.equal(called, false);
  assert.deepEqual(res, { sent: false, dryRun: true });
});

test('missing credentials fall back to dry-run', async () => {
  const res = await sendTelegram('hello', { botToken: '', chatId: '', dryRun: false }, async () => {
    throw new Error('should not be called');
  });
  assert.deepEqual(res, { sent: false, dryRun: true });
});

test('live send posts to Bot API and returns message id', async () => {
  let seenUrl = null;
  let seenBody = null;
  const fakeFetch = async (url, opts) => {
    seenUrl = url;
    seenBody = JSON.parse(opts.body);
    return { ok: true, json: async () => ({ ok: true, result: { message_id: 42 } }) };
  };
  const res = await sendTelegram('ping', { botToken: 'TOK', chatId: '123', dryRun: false }, fakeFetch);
  assert.equal(seenUrl, 'https://api.telegram.org/botTOK/sendMessage');
  assert.deepEqual(seenBody, { chat_id: '123', text: 'ping', disable_web_page_preview: true });
  assert.deepEqual(res, { sent: true, dryRun: false, messageId: 42 });
});
