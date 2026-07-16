# 📚 Документация функций - ЮMoney Shop

Полное описание всех функций, API endpoints и возможностей системы оплаты через ЮMoney (YooMoney).

---

## 🎯 Оглавление

- [Введение](#введение)
- [Архитектура](#архитектура)
- [База данных](#база-данных)
- [YooMoney Integration](#yoomoney-integration)
- [API Endpoints](#api-endpoints)
- [Frontend Components](#frontend-components)
- [Утилиты](#утилиты)
- [Реферальная система](#реферальная-система)
- [Система купонов](#система-купонов)
- [Безопасность](#безопасность)

---

## 🚀 Введение

Этот проект представляет собой полнофункциональную систему электронной коммерции с интеграцией платежей через **YooMoney (ЮMoney)** - один из крупнейших платежных сервисов в России.

### Основные возможности:

✅ **Прием платежей через YooMoney**
- Оплата с кошелька ЮMoney
- Оплата банковскими картами
- Оплата через мобильный телефон

✅ **Реферальная программа**
- Динамическая комиссия от 40% до 55%
- Автоматическое начисление вознаграждений
- Отслеживание эффективности

✅ **Система купонов**
- Процентные и фиксированные скидки
- Лимиты использований
- Срок действия

✅ **Управление заказами**
- Автоматическое отслеживание статуса
- История покупок
- Уведомления об оплате

---

## 🏗️ Архитектура

### Технологический стек:

```
Frontend:
- Next.js 16 (App Router)
- React 19
- TypeScript 5
- Tailwind CSS 4

Backend:
- Next.js API Routes
- PostgreSQL (через Drizzle ORM)
- Node.js

Payment:
- YooMoney API
- Webhook processing
- SHA-1 signature verification
```

### Структура проекта:

```
src/
├── app/
│   ├── api/
│   │   ├── payment/
│   │   │   ├── create/route.ts       # Создание платежа
│   │   │   └── yoomoney/route.ts     # Webhook YooMoney
│   │   ├── products/
│   │   │   └── [id]/route.ts         # Получение товара
│   │   └── orders/
│   │       └── [id]/route.ts         # Получение заказа
│   ├── product/
│   │   └── [id]/page.tsx             # Страница товара
│   ├── payment/
│   │   └── success/page.tsx          # Страница успешной оплаты
│   ├── page.tsx                      # Главная страница
│   └── layout.tsx
├── db/
│   ├── schema.ts                     # Схема базы данных
│   └── index.ts                      # Подключение к БД
└── lib/
    └── yoomoney.ts                   # Утилиты YooMoney
```

---

## 💾 База данных

### Таблица: `users`
Хранит информацию о пользователях.

| Поле        | Тип         | Описание                    |
|-------------|-------------|-----------------------------|
| id          | serial      | Уникальный идентификатор    |
| telegramId  | varchar(255)| Telegram ID (уникальный)    |
| username    | varchar(255)| Имя пользователя            |
| firstName   | varchar(255)| Имя                         |
| lastName    | varchar(255)| Фамилия                     |
| referredBy  | integer     | ID реферера (FK users.id)   |
| createdAt   | timestamp   | Дата регистрации            |

**Индексы:**
- `telegramId` - уникальный индекс
- `referredBy` - индекс для быстрого поиска рефералов

---

### Таблица: `products`
Каталог товаров.

| Поле           | Тип           | Описание                              |
|----------------|---------------|---------------------------------------|
| id             | serial        | Уникальный идентификатор              |
| name           | varchar(255)  | Название товара                       |
| description    | text          | Описание товара                       |
| price          | decimal(10,2) | Цена в рублях                         |
| productType    | varchar(50)   | Тип: 'invite_link' или 'digital'      |
| channelId      | varchar(255)  | ID канала (для invite_link)           |
| digitalContent | text          | Контент (для digital)                 |
| photoFileId    | varchar(255)  | ID фото товара                        |
| isActive       | boolean       | Активен ли товар                      |
| createdAt      | timestamp     | Дата создания                         |

**Типы товаров:**
- `invite_link` - одноразовая инвайт-ссылка в Telegram канал
- `digital` - цифровой контент (текст, файлы, ссылки)

---

### Таблица: `orders`
Заказы и платежи.

| Поле           | Тип           | Описание                              |
|----------------|---------------|---------------------------------------|
| id             | serial        | Уникальный идентификатор              |
| userId         | integer       | ID пользователя (FK users.id)         |
| productId      | integer       | ID товара (FK products.id)            |
| amount         | decimal(10,2) | Сумма к оплате                        |
| paymentMethod  | varchar(50)   | Метод оплаты ('yoomoney')             |
| status         | varchar(50)   | Статус заказа                         |
| paymentData    | jsonb         | Данные платежа (webhook payload)      |
| couponCode     | varchar(50)   | Примененный купон                     |
| discountAmount | decimal(10,2) | Сумма скидки                          |
| createdAt      | timestamp     | Дата создания                         |
| paidAt         | timestamp     | Дата оплаты                           |

**Статусы заказа:**
- `pending` - ожидает оплаты
- `paid` - оплачен
- `delivered` - доставлен
- `failed` - ошибка оплаты

---

### Таблица: `coupons`
Купоны и промокоды.

| Поле              | Тип           | Описание                          |
|-------------------|---------------|-----------------------------------|
| id                | serial        | Уникальный идентификатор          |
| code              | varchar(50)   | Код купона (уникальный)           |
| discountType      | varchar(20)   | Тип: 'percent' или 'fixed'        |
| discountPercent   | integer       | Процент скидки (для percent)      |
| discountAmount    | decimal(10,2) | Сумма скидки (для fixed)          |
| limitType         | varchar(20)   | Тип лимита: 'activations'/'amount'|
| usageLimit        | integer       | Лимит использований               |
| usageCount        | integer       | Количество использований          |
| maxDiscountAmount | decimal(10,2) | Максимальная сумма скидки         |
| isActive          | boolean       | Активен ли купон                  |
| expiresAt         | timestamp     | Дата истечения                    |
| createdAt         | timestamp     | Дата создания                     |

**Пример использования:**
```typescript
// Процентный купон со скидкой 20%
{
  code: "SALE20",
  discountType: "percent",
  discountPercent: 20,
  maxDiscountAmount: 500, // Максимум 500₽ скидки
  usageLimit: 100
}

// Фиксированный купон на 100₽
{
  code: "WELCOME100",
  discountType: "fixed",
  discountAmount: 100,
  usageLimit: 1000
}
```

---

### Таблица: `referralLinks`
Реферальные ссылки пользователей.

| Поле       | Тип         | Описание                     |
|------------|-------------|------------------------------|
| id         | serial      | Уникальный идентификатор     |
| userId     | integer     | ID пользователя (FK users.id)|
| code       | varchar(50) | Уникальный код ссылки        |
| clickCount | integer     | Количество кликов            |
| createdAt  | timestamp   | Дата создания                |

---

### Таблица: `referralBalances`
Балансы рефералов.

| Поле              | Тип           | Описание                          |
|-------------------|---------------|-----------------------------------|
| id                | serial        | Уникальный идентификатор          |
| userId            | integer       | ID пользователя (FK users.id)     |
| balanceRub        | decimal(10,2) | Текущий баланс в рублях           |
| totalEarned       | decimal(10,2) | Всего заработано                  |
| totalPurchases    | decimal(10,2) | Общая сумма покупок рефералов     |
| commissionPercent | integer       | Текущий процент комиссии          |
| updatedAt         | timestamp     | Дата последнего обновления        |

**Динамическая комиссия:**
```
0 - 10,000₽       → 40%
10,000 - 50,000₽  → 45%
50,000 - 100,000₽ → 50%
100,000₽+         → 55%
```

---

### Таблица: `purchases`
История покупок для реферальной системы.

| Поле             | Тип           | Описание                          |
|------------------|---------------|-----------------------------------|
| id               | serial        | Уникальный идентификатор          |
| buyerId          | integer       | ID покупателя (FK users.id)       |
| referrerId       | integer       | ID реферера (FK users.id)         |
| orderId          | integer       | ID заказа (FK orders.id)          |
| amount           | decimal(10,2) | Сумма покупки                     |
| commissionAmount | decimal(10,2) | Сумма комиссии                    |
| commissionPercent| integer       | Процент комиссии на момент покупки|
| createdAt        | timestamp     | Дата покупки                      |

---

### Таблица: `withdrawalRequests`
Заявки на вывод средств.

| Поле         | Тип           | Описание                       |
|--------------|---------------|--------------------------------|
| id           | serial        | Уникальный идентификатор       |
| userId       | integer       | ID пользователя (FK users.id)  |
| amountRub    | decimal(10,2) | Сумма в рублях                 |
| amountUsdt   | decimal(10,2) | Сумма в USDT                   |
| walletAddress| varchar(255)  | Адрес кошелька                 |
| status       | varchar(50)   | Статус: pending/approved/rejected|
| processedBy  | integer       | ID админа (FK users.id)        |
| processedAt  | timestamp     | Дата обработки                 |
| createdAt    | timestamp     | Дата создания                  |

---

### Таблица: `supportTickets`
Тикеты службы поддержки.

| Поле      | Тип         | Описание                            |
|-----------|-------------|-------------------------------------|
| id        | serial      | Уникальный идентификатор            |
| userId    | integer     | ID пользователя (FK users.id)       |
| category  | varchar(50) | Категория: support/payment/refund/technical|
| subject   | varchar(255)| Тема обращения                      |
| status    | varchar(50) | Статус: open/claimed/closed         |
| claimedBy | integer     | ID админа (FK users.id)             |
| createdAt | timestamp   | Дата создания                       |
| closedAt  | timestamp   | Дата закрытия                       |

---

### Таблица: `supportMessages`
Сообщения в тикетах.

| Поле     | Тип       | Описание                       |
|----------|-----------|--------------------------------|
| id       | serial    | Уникальный идентификатор       |
| ticketId | integer   | ID тикета (FK supportTickets.id)|
| userId   | integer   | ID отправителя (FK users.id)   |
| message  | text      | Текст сообщения                |
| isAdmin  | boolean   | Сообщение от админа            |
| createdAt| timestamp | Дата отправки                  |

---

### Таблица: `admins`
Администраторы системы.

| Поле        | Тип       | Описание                     |
|-------------|-----------|------------------------------|
| id          | serial    | Уникальный идентификатор     |
| userId      | integer   | ID пользователя (FK users.id)|
| permissions | jsonb     | JSON с разрешениями          |
| createdAt   | timestamp | Дата назначения              |

---

### Таблица: `botLogs`
Логи действий пользователей.

| Поле      | Тип          | Описание                     |
|-----------|--------------|------------------------------|
| id        | serial       | Уникальный идентификатор     |
| userId    | integer      | ID пользователя (FK users.id)|
| action    | varchar(100) | Действие                     |
| details   | jsonb        | Дополнительные данные        |
| createdAt | timestamp    | Дата действия                |

**Типы действий:**
- `JOIN` - регистрация
- `PURCHASE` - покупка
- `WITHDRAWAL_REQUEST` - заявка на вывод
- `TICKET_CREATED` - создание тикета

---

## 💳 YooMoney Integration

### Файл: `src/lib/yoomoney.ts`

Библиотека для работы с YooMoney API.

---

#### Функция: `createYooMoneyPaymentUrl()`

Создает URL для перенаправления пользователя на страницу оплаты YooMoney.

**Параметры:**
```typescript
interface YooMoneyPaymentParams {
  receiver: string;           // Номер кошелька YooMoney
  quickpay_form: 'shop' | 'donate' | 'button';
  targets: string;            // Назначение платежа
  paymentType: 'PC' | 'AC' | 'MC';  // PC - кошелек, AC - карта, MC - мобильный
  sum: number;                // Сумма
  label?: string;             // Уникальный ID платежа (order ID)
  successURL?: string;        // URL для редиректа после оплаты
}
```

**Возвращает:** `string` - URL для редиректа

**Пример использования:**
```typescript
const paymentUrl = createYooMoneyPaymentUrl({
  receiver: '410011234567890',
  quickpay_form: 'shop',
  targets: 'Оплата заказа #123',
  paymentType: 'PC',
  sum: 500.00,
  label: '123',
  successURL: 'https://example.com/payment/success?orderId=123'
});

// Редирект пользователя
window.location.href = paymentUrl;
```

**Важно:**
- `label` используется для идентификации платежа при получении webhook
- `receiver` - это номер вашего кошелька YooMoney
- `paymentType: 'PC'` - оплата с кошелька YooMoney
- `paymentType: 'AC'` - оплата картой

---

#### Функция: `verifyYooMoneyNotification()`

Проверяет подлинность уведомления от YooMoney с помощью SHA-1 подписи.

**Параметры:**
```typescript
interface YooMoneyNotification {
  notification_type: string;
  operation_id: string;
  amount: string;
  currency: string;
  datetime: string;
  sender: string;
  codepro: string;
  label: string;
  sha1_hash: string;
}

function verifyYooMoneyNotification(
  notification: YooMoneyNotification,
  secret: string
): boolean
```

**Алгоритм проверки:**
1. Формируется строка из полей уведомления и секретного ключа
2. Вычисляется SHA-1 хеш этой строки
3. Хеш сравнивается с `sha1_hash` из уведомления

**Пример:**
```typescript
const notification = {
  notification_type: 'p2p-incoming',
  operation_id: '123456789',
  amount: '500.00',
  currency: '643',
  datetime: '2026-01-15T10:30:00Z',
  sender: '410012345678',
  codepro: 'false',
  label: '123',
  sha1_hash: 'abcdef1234567890...'
};

const secret = process.env.YOOMONEY_NOTIFICATION_SECRET;
const isValid = verifyYooMoneyNotification(notification, secret);

if (isValid) {
  // Уведомление подлинное - обрабатываем платеж
} else {
  // Подпись не совпадает - возможная атака
}
```

**Безопасность:**
- Всегда проверяйте подпись перед обработкой платежа
- Секретный ключ храните в переменных окружения
- Никогда не показывайте секретный ключ клиенту

---

#### Функция: `formatYooMoneyAmount()`

Форматирует сумму для YooMoney (округляет до 2 знаков после запятой).

**Пример:**
```typescript
formatYooMoneyAmount(499.999);  // 500.00
formatYooMoneyAmount(100.1);    // 100.10
```

---

#### Функция: `getYooMoneyOperationDetails()`

Получает детали операции через YooMoney API (требует OAuth токен).

**Параметры:**
```typescript
async function getYooMoneyOperationDetails(
  operationId: string,
  accessToken: string
): Promise<any>
```

**Использование:**
```typescript
const details = await getYooMoneyOperationDetails(
  '123456789',
  process.env.YOOMONEY_ACCESS_TOKEN!
);
```

**Примечание:** Для использования этой функции необходимо получить OAuth токен через приложение YooMoney.

---

## 🔌 API Endpoints

### POST `/api/payment/create`

Создает новый заказ и возвращает URL для оплаты.

**Request Body:**
```typescript
{
  userId: number;          // ID пользователя
  productId: number;       // ID товара
  paymentMethod: 'yoomoney';
  couponCode?: string;     // Опционально: промокод
}
```

**Response (Success):**
```json
{
  "success": true,
  "orderId": 123,
  "amount": 450.00,
  "discountAmount": 50.00,
  "paymentUrl": "https://yoomoney.ru/quickpay/confirm.xml?..."
}
```

**Response (Error):**
```json
{
  "error": "Product not found"
}
```

**Логика работы:**
1. Проверка существования товара
2. Проверка активности товара
3. Применение купона (если указан)
4. Создание заказа в статусе `pending`
5. Генерация URL для оплаты YooMoney
6. Возврат URL клиенту

**Обработка купонов:**
```typescript
// Процентная скидка
if (coupon.discountType === 'percent') {
  discountAmount = (price * coupon.discountPercent) / 100;
  
  // Применяем максимальную скидку
  if (coupon.maxDiscountAmount) {
    discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount);
  }
}

// Фиксированная скидка
if (coupon.discountType === 'fixed') {
  discountAmount = coupon.discountAmount;
}

finalAmount = price - discountAmount;
```

**Пример использования:**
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

const data = await response.json();
if (data.success) {
  window.location.href = data.paymentUrl;
}
```

---

### POST `/api/payment/yoomoney`

Webhook endpoint для обработки уведомлений от YooMoney.

**Request (Form Data):**
YooMoney отправляет уведомление методом POST с `Content-Type: application/x-www-form-urlencoded`.

**Поля:**
- `notification_type` - тип уведомления
- `operation_id` - ID операции
- `amount` - сумма платежа
- `currency` - код валюты (643 = RUB)
- `datetime` - дата и время
- `sender` - кошелек отправителя
- `codepro` - защита кодом протекции
- `label` - метка платежа (order ID)
- `sha1_hash` - SHA-1 подпись

**Response:**
```json
{
  "success": true
}
```

**Логика обработки:**

```typescript
1. Получение данных из FormData
2. Проверка обязательных полей
3. Проверка SHA-1 подписи
   └─ Если подпись неверна → 400 Bad Request
4. Поиск заказа по label (order ID)
   └─ Если заказ не найден → 404 Not Found
5. Проверка статуса заказа
   └─ Если уже оплачен → 200 OK (Already processed)
6. Проверка суммы платежа
   └─ Если сумма не совпадает → 400 Bad Request
7. Обновление статуса заказа на 'paid'
8. Обработка реферальной комиссии
9. Возврат 200 OK
```

**Обработка реферальной комиссии:**
```typescript
async function processReferralCommission(userId, amount, orderId) {
  // 1. Получаем пользователя
  const user = await getUserById(userId);
  
  // 2. Проверяем наличие реферера
  if (!user.referredBy) return;
  
  // 3. Получаем баланс реферера
  const balance = await getReferralBalance(user.referredBy);
  
  // 4. Вычисляем комиссию
  const commission = (amount * balance.commissionPercent) / 100;
  
  // 5. Обновляем баланс
  await updateReferralBalance({
    userId: user.referredBy,
    balanceRub: balance.balanceRub + commission,
    totalEarned: balance.totalEarned + commission,
    totalPurchases: balance.totalPurchases + amount
  });
  
  // 6. Пересчитываем процент комиссии
  if (balance.totalPurchases >= 100000) {
    commissionPercent = 55;
  } else if (balance.totalPurchases >= 50000) {
    commissionPercent = 50;
  } // и т.д.
  
  // 7. Записываем покупку в историю
  await createPurchase({
    buyerId: userId,
    referrerId: user.referredBy,
    orderId,
    amount,
    commissionAmount: commission,
    commissionPercent: balance.commissionPercent
  });
}
```

**Настройка webhook в YooMoney:**

1. Войдите в настройки вашего кошелька YooMoney
2. Перейдите в раздел "HTTP-уведомления"
3. Укажите URL: `https://ваш-домен.com/api/payment/yoomoney`
4. Установите секретный ключ (notification_secret)
5. Сохраните настройки

**Важно:**
- Webhook должен быть доступен по HTTPS
- Проверяйте подпись каждого уведомления
- Обрабатывайте дублирующие уведомления (проверка статуса заказа)
- Логируйте все webhook для отладки

---

### GET `/api/products/[id]`

Получает информацию о товаре по ID.

**Параметры:**
- `id` - ID товара в URL

**Response (Success):**
```json
{
  "id": 1,
  "name": "VIP подписка",
  "description": "Доступ к закрытому каналу",
  "price": "500.00",
  "productType": "invite_link",
  "channelId": "@secret_channel",
  "isActive": true,
  "createdAt": "2026-01-15T10:00:00Z"
}
```

**Response (Error):**
```json
{
  "error": "Product not found"
}
```

**Использование:**
```typescript
const response = await fetch('/api/products/1');
const product = await response.json();
```

---

### GET `/api/orders/[id]`

Получает информацию о заказе по ID с данными товара.

**Параметры:**
- `id` - ID заказа в URL

**Response (Success):**
```json
{
  "id": 123,
  "userId": 1,
  "productId": 5,
  "productName": "VIP подписка",
  "amount": "450.00",
  "paymentMethod": "yoomoney",
  "status": "paid",
  "couponCode": "SALE20",
  "discountAmount": "50.00",
  "createdAt": "2026-01-15T10:00:00Z",
  "paidAt": "2026-01-15T10:05:00Z"
}
```

**Статусы заказа:**
- `pending` - ожидает оплаты
- `paid` - оплачен
- `delivered` - доставлен
- `failed` - ошибка

**Использование:**
```typescript
const response = await fetch('/api/orders/123');
const order = await response.json();

if (order.status === 'paid') {
  console.log('Заказ оплачен!');
}
```

---

## 🎨 Frontend Components

### Страница: `src/app/page.tsx`

Главная страница с каталогом товаров.

**Функции:**
- Отображение активных товаров в виде карточек
- Навигация на страницу товара
- Информация о возможностях системы

**Логика:**
```typescript
// 1. Получение активных товаров из БД
const activeProducts = await db
  .select()
  .from(products)
  .where(eq(products.isActive, true));

// 2. Рендеринг карточек товаров
{activeProducts.map(product => (
  <ProductCard
    key={product.id}
    name={product.name}
    description={product.description}
    price={product.price}
    link={`/product/${product.id}`}
  />
))}
```

**Секции страницы:**
- Header - навигация
- Hero - приветствие и основные преимущества
- Products Grid - каталог товаров
- Features - почему выбирают нас
- Footer - информация

---

### Страница: `src/app/product/[id]/page.tsx`

Страница товара с формой оплаты.

**Функции:**
- Отображение детальной информации о товаре
- Форма для ввода User ID
- Поле для промокода
- Кнопка "Оплатить через ЮMoney"

**State:**
```typescript
const [product, setProduct] = useState<Product | null>(null);
const [loading, setLoading] = useState(true);
const [couponCode, setCouponCode] = useState('');
const [userId, setUserId] = useState('');
const [creating, setCreating] = useState(false);
```

**Процесс покупки:**
```typescript
const handlePurchase = async () => {
  // 1. Валидация
  if (!userId) {
    alert('Введите User ID');
    return;
  }
  
  setCreating(true);
  
  try {
    // 2. Создание платежа
    const response = await fetch('/api/payment/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: parseInt(userId),
        productId: product.id,
        paymentMethod: 'yoomoney',
        couponCode: couponCode || undefined
      })
    });
    
    const data = await response.json();
    
    if (data.success) {
      // 3. Редирект на YooMoney
      window.location.href = data.paymentUrl;
    } else {
      alert(data.error);
    }
  } catch (error) {
    alert('Ошибка создания платежа');
  } finally {
    setCreating(false);
  }
};
```

**Компоненты:**
- Изображение товара (градиент + эмодзи)
- Название и описание
- Цена
- Форма покупки
- Инструкция "Как это работает?"

---

### Страница: `src/app/payment/success/page.tsx`

Страница после оплаты с проверкой статуса.

**Функции:**
- Автоматическая проверка статуса заказа
- Отображение статуса оплаты
- Ссылки на главную и мои заказы

**Автоматическая проверка:**
```typescript
useEffect(() => {
  const checkOrderStatus = async () => {
    const res = await fetch(`/api/orders/${orderId}`);
    if (res.ok) {
      const data = await res.json();
      setOrder(data);
    }
  };
  
  // Проверяем каждые 2 секунды
  const interval = setInterval(checkOrderStatus, 2000);
  
  // Останавливаем через 30 секунд
  setTimeout(() => clearInterval(interval), 30000);
  
  return () => clearInterval(interval);
}, [orderId]);
```

**Состояния:**
- ⏳ Проверка статуса (loading)
- ✅ Оплата успешна (paid/delivered)
- ⏰ Ожидаем оплату (pending)

---

## 🛠️ Утилиты

### Функция: `formatMoney(amount: number): string`

Форматирует сумму в рубли.

**Пример:**
```typescript
formatMoney(1000);      // "1,000.00 ₽"
formatMoney(500.5);     // "500.50 ₽"
formatMoney(1234567);   // "1,234,567.00 ₽"
```

---

### Функция: `displayName(user: User): string`

Возвращает красиво отформатированное имя пользователя.

**Логика:**
```typescript
if (user.username) {
  return `@${user.username}`;
}
if (user.firstName && user.lastName) {
  return `${user.firstName} ${user.lastName}`;
}
if (user.firstName) {
  return user.firstName;
}
return `User #${user.id}`;
```

---

### Функция: `rubToUsdt(rub: number, rate: number): number`

Конвертирует рубли в USDT.

**Пример:**
```typescript
const usdRate = 95.50;  // 1 USD = 95.50 RUB
const usdtRate = usdRate * 1.02;  // USDT чуть дороже USD

rubToUsdt(9550, usdtRate);  // ~100 USDT
```

---

### Функция: `getLiveUsdRate(): Promise<number>`

Получает актуальный курс USD→RUB с сайта ЦБ РФ.

**Пример:**
```typescript
const rate = await getLiveUsdRate();
console.log(`1 USD = ${rate} RUB`);
```

---

## 💰 Реферальная система

### Как работает:

1. **Регистрация через реферальную ссылку**
   - Пользователь переходит по ссылке: `https://t.me/bot?start=ref_ABC123`
   - При первом `/start` система привязывает его к рефереру
   - Поле `users.referredBy` устанавливается на ID реферера

2. **Создание реферальной ссылки**
   ```typescript
   const code = generateUniqueCode();  // Например: "ABC123"
   
   await db.insert(referralLinks).values({
     userId: user.id,
     code: code
   });
   
   const link = `https://t.me/${botUsername}?start=ref_${code}`;
   ```

3. **Покупка реферала**
   - Реферал совершает покупку
   - Система находит реферера через `users.referredBy`
   - Вычисляется комиссия: `amount * commissionPercent / 100`
   - Комиссия добавляется к балансу реферера

4. **Динамическая комиссия**
   ```typescript
   function calculateCommission(totalPurchases: number): number {
     if (totalPurchases >= 100000) return 55;
     if (totalPurchases >= 50000) return 50;
     if (totalPurchases >= 10000) return 45;
     return 40;
   }
   ```

5. **Вывод средств**
   - Минимальная сумма: 100₽
   - Конвертация в USDT по актуальному курсу
   - Создание заявки на вывод
   - Одобрение администратором
   - Отправка USDT на кошелек

### Таблицы реферальной системы:

**referralLinks** - хранит реферальные ссылки
**referralBalances** - балансы рефералов
**purchases** - история покупок рефералов
**withdrawalRequests** - заявки на вывод

### Метрики:

```typescript
interface ReferralMetrics {
  totalReferrals: number;        // Всего рефералов
  activeReferrals: number;       // Рефералы с покупками
  totalEarned: number;           // Всего заработано
  currentBalance: number;        // Текущий баланс
  totalPurchases: number;        // Общая сумма покупок рефералов
  commissionPercent: number;     // Текущий процент комиссии
  averagePurchase: number;       // Средний чек
  conversionRate: number;        // % рефералов с покупками
}
```

---

## 🎟️ Система купонов

### Типы купонов:

**1. Процентный купон:**
```typescript
{
  code: "SALE20",
  discountType: "percent",
  discountPercent: 20,
  maxDiscountAmount: 500,  // Макс. 500₽ скидки
  usageLimit: 100
}

// Расчет:
// Товар: 1000₽
// Скидка: 1000 * 0.20 = 200₽
// Итого: 800₽
```

**2. Фиксированный купон:**
```typescript
{
  code: "WELCOME100",
  discountType: "fixed",
  discountAmount: 100,
  usageLimit: 1000
}

// Расчет:
// Товар: 500₽
// Скидка: 100₽
// Итого: 400₽
```

### Лимиты:

**activations** - лимит по количеству использований:
```typescript
if (coupon.usageCount >= coupon.usageLimit) {
  throw new Error('Купон исчерпан');
}
```

**amount** - лимит по общей сумме скидок:
```typescript
const totalDiscount = calculateTotalDiscount(coupon.code);
if (totalDiscount + newDiscount > coupon.usageLimit) {
  throw new Error('Лимит суммы превышен');
}
```

### Срок действия:

```typescript
if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
  throw new Error('Купон истек');
}
```

### Применение купона:

```typescript
async function applyCoupon(
  productPrice: number,
  couponCode: string
): Promise<number> {
  // 1. Получаем купон
  const coupon = await getCouponByCode(couponCode);
  
  // 2. Проверяем валидность
  if (!coupon.isActive) throw new Error('Купон неактивен');
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    throw new Error('Купон истек');
  }
  
  // 3. Проверяем лимиты
  if (coupon.usageCount >= coupon.usageLimit) {
    throw new Error('Купон исчерпан');
  }
  
  // 4. Вычисляем скидку
  let discount = 0;
  
  if (coupon.discountType === 'percent') {
    discount = (productPrice * coupon.discountPercent) / 100;
    
    if (coupon.maxDiscountAmount) {
      discount = Math.min(discount, coupon.maxDiscountAmount);
    }
  } else {
    discount = coupon.discountAmount;
  }
  
  // 5. Увеличиваем счетчик
  await incrementCouponUsage(coupon.id);
  
  return discount;
}
```

---

## 🔒 Безопасность

### 1. Проверка подписи YooMoney

**Всегда** проверяйте SHA-1 подпись уведомлений:

```typescript
const isValid = verifyYooMoneyNotification(notification, secret);
if (!isValid) {
  return res.status(400).json({ error: 'Invalid signature' });
}
```

### 2. Защита от дублирующих уведомлений

```typescript
if (order.status === 'paid' || order.status === 'delivered') {
  return res.json({ success: true, message: 'Already processed' });
}
```

### 3. Проверка суммы платежа

```typescript
const paidAmount = parseFloat(notification.amount);
const expectedAmount = parseFloat(order.amount);

if (Math.abs(paidAmount - expectedAmount) > 0.01) {
  console.error(`Amount mismatch: ${paidAmount} !== ${expectedAmount}`);
  return res.status(400).json({ error: 'Amount mismatch' });
}
```

### 4. Хранение секретов

**Всегда** используйте переменные окружения:

```bash
# .env
YOOMONEY_WALLET=410011234567890
YOOMONEY_NOTIFICATION_SECRET=your-secret-key
```

**Никогда** не коммитьте `.env` в Git:
```gitignore
.env
.env.local
```

### 5. HTTPS для webhook

YooMoney требует HTTPS для webhook URL:
```
✅ https://example.com/api/payment/yoomoney
❌ http://example.com/api/payment/yoomoney
```

### 6. SQL Injection Protection

Drizzle ORM автоматически защищает от SQL инъекций:
```typescript
// ✅ Безопасно
await db.select().from(users).where(eq(users.id, userId));

// ❌ Опасно (не делайте так)
await db.execute(sql`SELECT * FROM users WHERE id = ${userId}`);
```

### 7. Rate Limiting

Рекомендуется добавить rate limiting для API endpoints:
```typescript
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 минут
  max: 100 // Максимум 100 запросов
});
```

---

## 🚀 Развертывание

### Переменные окружения:

```bash
# База данных
DATABASE_URL=postgresql://user:password@localhost:5432/dbname

# YooMoney
YOOMONEY_WALLET=410011234567890
YOOMONEY_NOTIFICATION_SECRET=your-secret-key

# Приложение
NEXT_PUBLIC_BASE_URL=https://yourdomain.com
```

### Настройка YooMoney:

1. Зарегистрируйте кошелек на https://yoomoney.ru
2. Получите номер кошелька (например, 410011234567890)
3. В настройках кошелька включите "HTTP-уведомления"
4. Укажите webhook URL: `https://yourdomain.com/api/payment/yoomoney`
5. Установите секретный ключ (notification_secret)
6. Сохраните настройки

### Применение схемы БД:

```bash
# Применить изменения в БД
npx drizzle-kit push

# Или создать миграцию
npx drizzle-kit generate
npx drizzle-kit migrate
```

### Запуск:

```bash
# Development
npm run dev

# Production
npm run build
npm run start
```

---

## 📊 Мониторинг и логирование

### Логирование webhook:

```typescript
// В /api/payment/yoomoney/route.ts
console.log('YooMoney notification:', {
  operation_id: notification.operation_id,
  amount: notification.amount,
  label: notification.label,
  status: 'processing'
});

// После успешной обработки
console.log(`Payment processed: Order #${orderId}, Amount: ${amount}`);
```

### Логирование ошибок:

```typescript
try {
  // ...
} catch (error) {
  console.error('Payment error:', {
    error: error.message,
    stack: error.stack,
    orderId,
    notification
  });
}
```

### Метрики для мониторинга:

- Количество созданных заказов
- Количество успешных платежей
- Средняя сумма заказа
- Конверсия pending → paid
- Количество ошибок webhook
- Время обработки платежа

---

## 🎯 Заключение

Эта документация охватывает все основные функции и возможности системы. 

### Основные преимущества:

✅ **Простая интеграция** - несколько переменных окружения
✅ **Безопасность** - проверка подписей, HTTPS, защита от SQL инъекций
✅ **Масштабируемость** - PostgreSQL + Drizzle ORM
✅ **Реферальная система** - автоматическое начисление комиссий
✅ **Гибкость** - система купонов, динамические комиссии

### Поддержка:

При возникновении вопросов:
1. Проверьте логи в консоли
2. Убедитесь, что webhook настроен правильно
3. Проверьте переменные окружения
4. Посмотрите таблицу `bot_logs` в БД

---

**Версия документации:** 1.0.0
**Дата обновления:** 15 января 2026
