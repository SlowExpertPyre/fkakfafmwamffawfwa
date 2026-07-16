# 💳 ЮMoney Shop - Интеграция платежей через YooMoney

Полнофункциональный интернет-магазин с приемом платежей через **ЮMoney (YooMoney)** - крупнейший платежный сервис России.

![Next.js](https://img.shields.io/badge/Next.js-16-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-latest-blue)
![YooMoney](https://img.shields.io/badge/YooMoney-Integration-purple)

📖 **Документация:** [Русский](./README.ru.md) | English | [Индекс всех документов](./DOCS_INDEX.md)

---

## ✨ Возможности

### 💰 Прием платежей
- ✅ Оплата через кошелек ЮMoney
- ✅ Оплата банковскими картами
- ✅ Оплата через мобильный телефон
- ✅ Автоматическая обработка webhook
- ✅ Проверка SHA-1 подписи

### 🎯 Реферальная программа
- ✅ Динамическая комиссия от 40% до 55%
- ✅ Автоматическое начисление вознаграждений
- ✅ Вывод средств в USDT
- ✅ Детальная статистика

### 🎟️ Система купонов
- ✅ Процентные скидки
- ✅ Фиксированные скидки
- ✅ Лимиты использований
- ✅ Срок действия

### 🛍️ Магазин
- ✅ Каталог товаров
- ✅ Цифровые товары
- ✅ Инвайт-ссылки в каналы
- ✅ Автоматическая доставка

---

## 🚀 Быстрый старт

### 1. Клонирование репозитория

```bash
git clone https://github.com/yourusername/yoomoney-shop.git
cd yoomoney-shop
```

### 2. Установка зависимостей

```bash
npm install
```

### 3. Настройка базы данных

```bash
# Создайте PostgreSQL базу данных
createdb app_db

# Примените схему
npx drizzle-kit push
```

### 4. Настройка переменных окружения

Скопируйте `.env.example` в `.env` и заполните:

```bash
cp .env.example .env
```

Отредактируйте `.env`:

```env
# База данных
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db

# YooMoney
YOOMONEY_WALLET=410011234567890
YOOMONEY_NOTIFICATION_SECRET=your-secret-key

# Приложение
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

### 5. Запуск

```bash
# Development
npm run dev

# Production
npm run build
npm run start
```

Откройте http://localhost:3000

---

## 🔧 Настройка YooMoney

### Шаг 1: Получение кошелька

1. Зарегистрируйтесь на https://yoomoney.ru
2. Получите номер кошелька (например, `410011234567890`)
3. Запишите его в `.env` как `YOOMONEY_WALLET`

### Шаг 2: Настройка webhook

1. Войдите в настройки кошелька
2. Перейдите в раздел **"HTTP-уведомления"**
3. Включите уведомления
4. Укажите URL: `https://ваш-домен.com/api/payment/yoomoney`
5. Установите секретный ключ (любая строка, например `my-secret-key-123`)
6. Запишите его в `.env` как `YOOMONEY_NOTIFICATION_SECRET`
7. Сохраните настройки

⚠️ **Важно:** Webhook URL должен быть доступен по **HTTPS**. Для тестирования можно использовать [ngrok](https://ngrok.com/).

---

## 📚 Документация

### Структура проекта

```
src/
├── app/
│   ├── api/
│   │   ├── payment/
│   │   │   ├── create/route.ts       # Создание платежа
│   │   │   └── yoomoney/route.ts     # Webhook YooMoney
│   │   ├── products/[id]/route.ts    # API товаров
│   │   └── orders/[id]/route.ts      # API заказов
│   ├── product/[id]/page.tsx         # Страница товара
│   ├── payment/success/page.tsx      # Успешная оплата
│   ├── docs/page.tsx                 # Документация
│   └── page.tsx                      # Главная
├── db/
│   ├── schema.ts                     # Схема БД
│   └── index.ts                      # Подключение к БД
└── lib/
    └── yoomoney.ts                   # Утилиты YooMoney
```

### API Endpoints

#### `POST /api/payment/create`
Создает заказ и возвращает URL для оплаты.

**Request:**
```json
{
  "userId": 1,
  "productId": 5,
  "paymentMethod": "yoomoney",
  "couponCode": "SALE20"
}
```

**Response:**
```json
{
  "success": true,
  "orderId": 123,
  "amount": 450.00,
  "paymentUrl": "https://yoomoney.ru/quickpay/confirm.xml?..."
}
```

#### `POST /api/payment/yoomoney`
Webhook для обработки уведомлений от YooMoney.

Автоматически вызывается YooMoney при поступлении платежа.

---

## 💾 База данных

### Основные таблицы

| Таблица             | Описание                     |
|---------------------|------------------------------|
| `users`             | Пользователи                 |
| `products`          | Каталог товаров              |
| `orders`            | Заказы и платежи             |
| `coupons`           | Промокоды                    |
| `referralLinks`     | Реферальные ссылки           |
| `referralBalances`  | Балансы рефералов            |
| `purchases`         | История покупок              |
| `withdrawalRequests`| Заявки на вывод средств      |

Полная схема в файле `src/db/schema.ts`.

---

## 🎓 Примеры использования

### Создание товара

```sql
INSERT INTO products (name, description, price, product_type, is_active)
VALUES (
  'VIP подписка',
  'Доступ к закрытому каналу на месяц',
  500.00,
  'invite_link',
  true
);
```

### Создание купона

```sql
INSERT INTO coupons (
  code,
  discount_type,
  discount_percent,
  max_discount_amount,
  usage_limit,
  is_active
) VALUES (
  'SALE20',
  'percent',
  20,
  500,
  100,
  true
);
```

### Проверка баланса реферала

```typescript
const [balance] = await db
  .select()
  .from(referralBalances)
  .where(eq(referralBalances.userId, userId))
  .limit(1);

console.log(`Баланс: ${balance.balanceRub} ₽`);
console.log(`Комиссия: ${balance.commissionPercent}%`);
```

---

## 🔒 Безопасность

### Проверка подписи YooMoney

Каждое уведомление от YooMoney проверяется на подлинность:

```typescript
import { verifyYooMoneyNotification } from '@/lib/yoomoney';

const isValid = verifyYooMoneyNotification(
  notification,
  process.env.YOOMONEY_NOTIFICATION_SECRET
);

if (!isValid) {
  return res.status(400).json({ error: 'Invalid signature' });
}
```

### Защита от SQL инъекций

Используется Drizzle ORM с автоматической защитой:

```typescript
// ✅ Безопасно
await db.select().from(users).where(eq(users.id, userId));
```

### HTTPS для webhook

YooMoney требует HTTPS для webhook URL. Для тестирования используйте:

```bash
# Установите ngrok
npm install -g ngrok

# Запустите туннель
ngrok http 3000

# Используйте HTTPS URL для webhook
```

---

## 📊 Реферальная система

### Уровни комиссии

Комиссия автоматически увеличивается по мере роста объема покупок рефералов:

| Объем покупок      | Комиссия |
|--------------------|----------|
| 0 - 10,000₽        | 40%      |
| 10,000 - 50,000₽   | 45%      |
| 50,000 - 100,000₽  | 50%      |
| 100,000₽+          | 55%      |

### Пример

```
1. Пользователь А регистрируется
2. Получает реферальную ссылку
3. Делится с друзьями
4. Пользователь Б регистрируется по ссылке
5. Пользователь Б покупает товар за 1000₽
6. Пользователь А получает 400₽ (40% комиссия)
```

---

## 🛠️ Технологии

- **Next.js 16** - React фреймворк с App Router
- **TypeScript 5** - Типизация
- **PostgreSQL** - База данных
- **Drizzle ORM** - ORM для PostgreSQL
- **Tailwind CSS 4** - Стилизация
- **YooMoney API** - Прием платежей

---

## 📖 Полная документация

Детальное описание всех функций и API доступно в файле **[FUNCTIONS.md](./FUNCTIONS.md)**.

Включает:
- Архитектуру системы
- Описание всех таблиц БД
- Детальное описание YooMoney API
- Все API endpoints с примерами
- Реферальную систему
- Систему купонов
- Безопасность и best practices

---

## 🐛 Отладка

### Проверка webhook

Логи webhook сохраняются в консоль:

```typescript
console.log('YooMoney notification:', notification);
```

### Проверка статуса заказа

```sql
SELECT * FROM orders WHERE id = 123;
```

### Просмотр логов действий

```sql
SELECT * FROM bot_logs ORDER BY created_at DESC LIMIT 10;
```

---

## 🤝 Вклад в проект

Приветствуются pull requests! Для больших изменений сначала откройте issue.

---

## 📝 Лицензия

MIT License - используйте свободно для коммерческих и некоммерческих проектов.

---

## 💬 Поддержка

Если у вас возникли вопросы:

1. Проверьте [FUNCTIONS.md](./FUNCTIONS.md)
2. Посмотрите логи в консоли
3. Убедитесь, что webhook настроен правильно
4. Проверьте переменные окружения
5. Создайте issue в репозитории

---

## 🎉 Благодарности

Спасибо YooMoney за удобное API и документацию!

---

**Версия:** 1.0.0  
**Последнее обновление:** 15 января 2026

🚀 **Готовы начать?** Следуйте инструкциям в разделе [Быстрый старт](#-быстрый-старт)!
