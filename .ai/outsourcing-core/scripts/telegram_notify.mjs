#!/usr/bin/env node
/**
 * Script: .ai/outsourcing-core/scripts/telegram_notify.mjs
 * Purpose: Sends instant Telegram review notifications whenever an AISE task/PR is ready for review.
 * Loads TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID from environment variables, .aise/.env, or idea/expense-management-app/.env.
 */

import fs from 'node:fs';
import path from 'node:path';

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const result = {};
  for (const line of fs.readFileSync(filePath, 'utf-8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx > 0) {
      const k = trimmed.slice(0, idx).trim();
      const v = trimmed.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
      result[k] = v;
    }
  }
  return result;
}

const rootDir = process.cwd();
const envSources = [
  parseEnvFile(path.join(rootDir, '.aise', '.env')),
  parseEnvFile(path.join(rootDir, 'idea', 'expense-management-app', '.env'))
];

const botToken =
  process.env.TELEGRAM_BOT_TOKEN ||
  envSources[0].TELEGRAM_BOT_TOKEN ||
  envSources[1].TELEGRAM_BOT_TOKEN;

const chatId =
  process.env.TELEGRAM_CHAT_ID ||
  envSources[0].TELEGRAM_CHAT_ID ||
  envSources[1].TELEGRAM_CHAT_ID;

if (!botToken || !chatId) {
  console.error('❌ [TELEGRAM] Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID.');
  process.exit(1);
}

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [k, ...v] = arg.replace(/^--/, '').split('=');
    return [k, v.join('=') || true];
  })
);

const messageText =
  typeof args.message === 'string'
    ? args.message.replace(/\\n/g, '\n')
    : '🤖 <b>[AISE Notification]</b> New Pull Request is ready for your 5-minute review.';

const url = `https://api.telegram.org/bot${botToken}/sendMessage`;

const res = await fetch(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    chat_id: chatId,
    text: messageText,
    parse_mode: 'HTML',
    disable_web_page_preview: false
  })
});

if (!res.ok) {
  const errBody = await res.text();
  console.error(`❌ [TELEGRAM] HTTP ${res.status}: ${errBody}`);
  process.exit(1);
}

const data = await res.json();
console.log(`✅ [TELEGRAM] Sent message_id=${data?.result?.message_id} to chat_id=${chatId}`);
