#!/usr/bin/env tsx

import 'dotenv/config';
import { startBot } from './index';

// Проверка переменных окружения
if (!process.env.TELEGRAM_BOT_TOKEN) {
  console.error('❌ TELEGRAM_BOT_TOKEN not set in .env');
  process.exit(1);
}

if (!process.env.YOOMONEY_WALLET) {
  console.error('❌ YOOMONEY_WALLET not set in .env');
  process.exit(1);
}

if (!process.env.DATABASE_URL) {
  console.error('❌ DATABASE_URL not set in .env');
  process.exit(1);
}

// Запускаем бота
startBot().catch((error) => {
  console.error('❌ Bot failed to start:', error);
  process.exit(1);
});
