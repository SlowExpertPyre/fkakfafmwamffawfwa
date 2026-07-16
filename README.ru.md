# 💳 ЮMoney Shop - Платежная система для России

> **Полная интеграция с YooMoney (ЮMoney)** - принимайте платежи от российских пользователей

🤖 **+ Telegram Bot** с inline кнопками для автоматизации продаж!

⚡ **[Быстрый старт за 5 минут →](./QUICK_START.md)**

---

## 🎯 Что это?

Готовое решение для приема платежей через **ЮMoney** (бывший Яндекс.Деньги) - крупнейшую российскую платежную систему.

### 🚀 Два режима работы:

1. **🌐 Веб-приложение** - полноценный сайт на Next.js
2. **🤖 Telegram бот** - продажи прямо в мессенджере

### 💰 Способы оплаты:
- Кошелек ЮMoney
- Банковские карты (Visa, MasterCard, МИР)
- Мобильный телефон
- Интернет-банкинг

---

## ⚡ Быстрый старт

### 1. Установка

```bash
git clone <repo-url>
cd yoomoney-shop
npm install
```

### 2. База данных

```bash
createdb app_db
npm run db:push
npm run db:seed
```

### 3. Настройка

Создайте `.env`:

```env
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db
YOOMONEY_WALLET=410011234567890
YOOMONEY_NOTIFICATION_SECRET=ваш-секрет
TELEGRAM_BOT_TOKEN=123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11
TELEGRAM_BOT_USERNAME=your_bot_username
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

### 4. Запуск

```bash
# Веб-приложение
npm run dev

# Telegram бот
npm run bot:dev

# Оба одновременно (в разных терминалах)
npm run dev & npm run bot:dev
```

Откройте:
- 🌐 http://localhost:3000 - веб-интерфейс
- 🤖 @your_bot_username - Telegram бот

---

## 📚 Документация

### Основные файлы:

| Файл | Описание |
|------|----------|
| [FUNCTIONS.md](./FUNCTIONS.md) | 📖 Полная документация всех функций |
| [INTEGRATION_GUIDE.md](./INTEGRATION_GUIDE.md) | 🚀 Пошаговое руководство по настройке |
| [TELEGRAM_BOT.md](./TELEGRAM_BOT.md) | 🤖 Документация Telegram бота |
| [README.md](./README.md) | 📝 Общая информация (English) |

---

## 🎓 Функции

### 💳 Платежи
- Автоматическая обработка платежей
- Проверка SHA-1 подписи
- Webhook для уведомлений
- Защита от дублирующих платежей

### 💰 Реферальная программа
- До 55% комиссии
- Автоматическое начисление
- Вывод в USDT
- Детальная статистика

### 🎟️ Купоны
- Процентные скидки
- Фиксированные скидки
- Лимиты использования
- Срок действия

### 🛍️ Магазин
- Каталог товаров
- Цифровые товары
- Инвайт-ссылки
- Автодоставка

---

## 🔧 Технологии

- **Next.js 16** - фреймворк
- **TypeScript** - типизация
- **PostgreSQL** - база данных
- **Drizzle ORM** - ORM
- **Tailwind CSS** - стили
- **YooMoney API** - платежи

---

## 📖 Примеры кода

### Создание платежа

```typescript
const response = await fetch('/api/payment/create', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    userId: 1,
    productId: 5,
    paymentMethod: 'yoomoney',
    couponCode: 'SALE20'
  })
});

const { paymentUrl } = await response.json();
window.location.href = paymentUrl;
```

### Проверка статуса заказа

```typescript
const order = await fetch('/api/orders/123').then(r => r.json());

if (order.status === 'paid') {
  console.log('Оплачено!');
}
```

---

## 🔒 Безопасность

### ✅ Что реализовано:

- SHA-1 проверка подписи webhook
- HTTPS для webhook URL
- Защита от SQL инъекций (Drizzle ORM)
- Проверка сумм платежей
- Защита от дублирующих уведомлений
- Секреты в переменных окружения

---

## 📊 База данных

### Основные таблицы:

```
users              - пользователи
products           - товары
orders             - заказы
coupons            - промокоды
referralLinks      - реф. ссылки
referralBalances   - балансы
purchases          - покупки
withdrawalRequests - выводы
supportTickets     - поддержка
```

Полная схема в [src/db/schema.ts](./src/db/schema.ts)

---

## 🎯 API Endpoints

### Создание платежа
```
POST /api/payment/create
```

### Webhook YooMoney
```
POST /api/payment/yoomoney
```

### Получение товара
```
GET /api/products/[id]
```

### Получение заказа
```
GET /api/orders/[id]
```

Подробнее в [FUNCTIONS.md](./FUNCTIONS.md)

---

## 🚀 Развертывание

### Рекомендуемые платформы:

- **Vercel** - для Next.js (рекомендуется)
- **Railway** - PostgreSQL + Next.js
- **Render** - полный стек
- **VPS** - полный контроль

### Требования:

- Node.js 18+
- PostgreSQL 14+
- HTTPS (обязательно для webhook)

Подробная инструкция в [INTEGRATION_GUIDE.md](./INTEGRATION_GUIDE.md)

---

## 💡 Советы

### Для локальной разработки:

Используйте **ngrok** для тестирования webhook:

```bash
npm install -g ngrok
ngrok http 3000
```

### Для production:

1. Получите SSL сертификат
2. Настройте webhook в YooMoney
3. Используйте длинный секретный ключ
4. Включите логирование
5. Настройте мониторинг

---

## 🐛 Решение проблем

### Webhook не приходит?

1. Проверьте URL в настройках YooMoney
2. Убедитесь, что используется HTTPS
3. Проверьте логи сервера

### Invalid signature?

Секретный ключ в `.env` не совпадает с YooMoney.

### Amount mismatch?

Проверьте округление суммы до 2 знаков.

Подробнее в [INTEGRATION_GUIDE.md](./INTEGRATION_GUIDE.md#7-решение-проблем)

---

## 📞 Поддержка

- 📖 Документация: [FUNCTIONS.md](./FUNCTIONS.md)
- 🚀 Руководство: [INTEGRATION_GUIDE.md](./INTEGRATION_GUIDE.md)
- 🐛 Баги: GitHub Issues
- 💬 Вопросы: Discussions

---

## 📄 Лицензия

MIT License - свободное использование

---

## 🎉 Благодарности

Спасибо **YooMoney** за удобное API!

---

**Версия:** 1.0.0  
**Язык:** Русский 🇷🇺  
**English version:** [README.md](./README.md)

🚀 **Начните прямо сейчас:** [INTEGRATION_GUIDE.md](./INTEGRATION_GUIDE.md)
