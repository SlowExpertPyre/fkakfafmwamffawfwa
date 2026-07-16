# 📋 Шпаргалка - YooMoney Integration

Быстрый справочник по всем основным командам и функциям.

---

## ⚙️ Команды

### Установка и настройка

```bash
# Клонирование
git clone <repo-url>
cd yoomoney-shop

# Установка
npm install

# База данных
createdb app_db
npm run db:push
npm run db:seed

# Запуск
npm run dev              # Development
npm run build            # Production build
npm start                # Production server

# Дополнительные команды
npm run typecheck        # Проверка типов
npm run lint             # Линтинг
```

---

## 🔐 Переменные окружения

```env
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db
YOOMONEY_WALLET=410011234567890
YOOMONEY_NOTIFICATION_SECRET=your-secret-key
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

---

## 🔌 API Endpoints

### Создание платежа
```typescript
POST /api/payment/create

Request:
{
  userId: number,
  productId: number,
  paymentMethod: 'yoomoney',
  couponCode?: string
}

Response:
{
  success: true,
  orderId: number,
  amount: number,
  paymentUrl: string
}
```

### Webhook YooMoney
```typescript
POST /api/payment/yoomoney

Автоматически вызывается YooMoney
Проверяет SHA-1 подпись
Обновляет статус заказа
Начисляет реферальную комиссию
```

### Получение товара
```typescript
GET /api/products/[id]

Response:
{
  id: number,
  name: string,
  description: string,
  price: string,
  isActive: boolean
}
```

### Получение заказа
```typescript
GET /api/orders/[id]

Response:
{
  id: number,
  status: 'pending' | 'paid' | 'delivered',
  amount: string,
  productName: string
}
```

---

## 💾 База данных

### Основные таблицы

```sql
-- Пользователи
SELECT * FROM users WHERE telegram_id = '123';

-- Товары
SELECT * FROM products WHERE is_active = true;

-- Заказы
SELECT * FROM orders WHERE status = 'pending';

-- Купоны
SELECT * FROM coupons WHERE is_active = true;

-- Реф. балансы
SELECT * FROM referral_balances WHERE user_id = 1;
```

### Создание товара

```sql
INSERT INTO products (name, description, price, product_type, is_active)
VALUES ('Товар', 'Описание', 500.00, 'digital', true);
```

### Создание купона

```sql
INSERT INTO coupons (
  code,
  discount_type,
  discount_percent,
  usage_limit,
  is_active
) VALUES ('SALE20', 'percent', 20, 100, true);
```

---

## 🔧 YooMoney Утилиты

### Создание платежа

```typescript
import { createYooMoneyPaymentUrl } from '@/lib/yoomoney';

const url = createYooMoneyPaymentUrl({
  receiver: process.env.YOOMONEY_WALLET,
  quickpay_form: 'shop',
  targets: 'Оплата заказа #123',
  paymentType: 'PC',
  sum: 500.00,
  label: '123',
  successURL: 'https://site.com/success'
});

// Редирект
window.location.href = url;
```

### Проверка подписи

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

---

## 💰 Реферальная система

### Структура комиссии

```typescript
if (totalPurchases >= 100000) return 55;
if (totalPurchases >= 50000)  return 50;
if (totalPurchases >= 10000)  return 45;
return 40;
```

### Создание реф. ссылки

```typescript
const code = generateUniqueCode(); // 'ABC123'
const link = `https://t.me/bot?start=ref_${code}`;

await db.insert(referralLinks).values({
  userId: user.id,
  code: code
});
```

### Начисление комиссии

```typescript
const commission = (amount * commissionPercent) / 100;

await db.update(referralBalances)
  .set({
    balanceRub: sql`${referralBalances.balanceRub} + ${commission}`,
    totalEarned: sql`${referralBalances.totalEarned} + ${commission}`
  })
  .where(eq(referralBalances.userId, referrerId));
```

---

## 🎟️ Купоны

### Применение купона

```typescript
// Процентная скидка
if (coupon.discountType === 'percent') {
  discount = (price * coupon.discountPercent) / 100;
  if (coupon.maxDiscountAmount) {
    discount = Math.min(discount, coupon.maxDiscountAmount);
  }
}

// Фиксированная скидка
if (coupon.discountType === 'fixed') {
  discount = coupon.discountAmount;
}

finalPrice = price - discount;
```

### Проверка валидности

```typescript
// Активность
if (!coupon.isActive) throw new Error('Купон неактивен');

// Срок действия
if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
  throw new Error('Купон истек');
}

// Лимит использований
if (coupon.usageCount >= coupon.usageLimit) {
  throw new Error('Купон исчерпан');
}
```

---

## 🐛 Отладка

### Логирование

```typescript
// В route.ts
console.log('YooMoney notification:', notification);
console.log('Payment processed:', { orderId, amount });
```

### Проверка webhook

```bash
# Проверить доступность
curl -X POST https://site.com/api/payment/yoomoney

# Должен вернуть 400 (это нормально)
```

### Просмотр логов БД

```sql
SELECT * FROM bot_logs ORDER BY created_at DESC LIMIT 10;
SELECT * FROM orders WHERE status = 'pending';
```

---

## 🧪 Тестирование

### Тестовые данные

```bash
npm run db:seed
```

Создаст:
- User ID: 1, 2
- Товары: 5 активных
- Купоны: SALE20, WELCOME100, MEGA50, VIP500

### Тестовый платеж

```typescript
const response = await fetch('/api/payment/create', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    userId: 1,
    productId: 1,
    paymentMethod: 'yoomoney',
    couponCode: 'SALE20'
  })
});

const { paymentUrl } = await response.json();
console.log(paymentUrl);
```

---

## 🔒 Безопасность

### Проверки webhook

```typescript
// 1. Проверка подписи
const isValid = verifyYooMoneyNotification(notification, secret);

// 2. Проверка дублей
if (order.status === 'paid') return;

// 3. Проверка суммы
const diff = Math.abs(paidAmount - expectedAmount);
if (diff > 0.01) throw new Error('Amount mismatch');
```

### Защита секретов

```typescript
// ❌ Плохо
const secret = 'my-secret';

// ✅ Хорошо
const secret = process.env.YOOMONEY_NOTIFICATION_SECRET;
```

---

## 🚀 Развертывание

### Production checklist

```bash
# 1. Переменные окружения установлены
✓ DATABASE_URL
✓ YOOMONEY_WALLET
✓ YOOMONEY_NOTIFICATION_SECRET
✓ NEXT_PUBLIC_BASE_URL

# 2. База данных
✓ Создана
✓ Схема применена (npm run db:push)
✓ Тестовые данные (опционально)

# 3. YooMoney
✓ Webhook настроен
✓ HTTPS работает
✓ Тестовый платеж проведен

# 4. Код
✓ npm run build - успешно
✓ Тесты пройдены
✓ Логирование настроено
```

### Vercel

```bash
# 1. Install CLI
npm i -g vercel

# 2. Deploy
vercel

# 3. Добавить переменные окружения в dashboard
# 4. Обновить webhook URL в YooMoney
```

---

## 📱 Быстрые ссылки

- [Полная документация](./FUNCTIONS.md)
- [Руководство по интеграции](./INTEGRATION_GUIDE.md)
- [README на русском](./README.ru.md)
- [YooMoney API](https://yoomoney.ru/docs)

---

## 💡 Полезные SQL запросы

```sql
-- Топ товаров по продажам
SELECT p.name, COUNT(o.id) as sales, SUM(o.amount) as revenue
FROM orders o
JOIN products p ON o.product_id = p.id
WHERE o.status = 'paid'
GROUP BY p.id
ORDER BY revenue DESC;

-- Статистика рефералов
SELECT u.username, rb.balance_rub, rb.total_earned, rb.commission_percent
FROM referral_balances rb
JOIN users u ON rb.user_id = u.id
ORDER BY rb.total_earned DESC;

-- Использование купонов
SELECT c.code, c.usage_count, c.discount_type, c.discount_percent
FROM coupons c
WHERE c.is_active = true
ORDER BY c.usage_count DESC;

-- Последние заказы
SELECT o.id, u.username, p.name, o.amount, o.status, o.created_at
FROM orders o
JOIN users u ON o.user_id = u.id
JOIN products p ON o.product_id = p.id
ORDER BY o.created_at DESC
LIMIT 10;
```

---

## 🎯 Типичные задачи

### Добавить новый товар

```typescript
await db.insert(products).values({
  name: 'Новый товар',
  description: 'Описание',
  price: '1000.00',
  productType: 'digital',
  digitalContent: 'Контент',
  isActive: true
});
```

### Создать купон на 30%

```typescript
await db.insert(coupons).values({
  code: 'SUPER30',
  discountType: 'percent',
  discountPercent: 30,
  maxDiscountAmount: '1000.00',
  usageLimit: 50,
  isActive: true,
  expiresAt: new Date('2026-12-31')
});
```

### Проверить баланс пользователя

```typescript
const [balance] = await db
  .select()
  .from(referralBalances)
  .where(eq(referralBalances.userId, userId));

console.log(`Баланс: ${balance.balanceRub}₽`);
console.log(`Комиссия: ${balance.commissionPercent}%`);
```

---

**Обновлено:** 15.01.2026  
**Версия:** 1.0.0
