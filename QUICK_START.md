# ⚡ Быстрый старт за 5 минут

Минимальное руководство для немедленного запуска проекта.

---

## 1️⃣ Установка (1 минута)

```bash
# Клонируйте репозиторий
git clone <your-repo-url>
cd yoomoney-shop

# Установите зависимости
npm install
```

---

## 2️⃣ База данных (1 минута)

```bash
# Создайте БД
createdb app_db

# Примените схему
npm run db:push

# Заполните тестовыми данными
npm run db:seed
```

---

## 3️⃣ Настройка (2 минуты)

### Создайте Telegram бота:

1. Откройте [@BotFather](https://t.me/BotFather)
2. Отправьте `/newbot`
3. Следуйте инструкциям
4. Скопируйте токен

### Настройте `.env`:

```bash
cp .env.example .env
nano .env
```

Минимальная конфигурация:

```env
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db
YOOMONEY_WALLET=410011234567890
YOOMONEY_NOTIFICATION_SECRET=any-secret-key-123
TELEGRAM_BOT_TOKEN=ваш-токен-от-BotFather
TELEGRAM_BOT_USERNAME=ваш_username_бота
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

> ⚠️ **Важно:** 
> - `YOOMONEY_WALLET` - получите на yoomoney.ru
> - `YOOMONEY_NOTIFICATION_SECRET` - придумайте сами (любая строка)
> - `TELEGRAM_BOT_TOKEN` - получите от @BotFather

---

## 4️⃣ Запуск (1 минута)

### Вариант А: Веб-приложение

```bash
npm run dev
```

Откройте: http://localhost:3000

### Вариант Б: Telegram бот

```bash
npm run bot:dev
```

Откройте вашего бота в Telegram и отправьте `/start`

### Вариант В: Оба (рекомендуется)

```bash
# Терминал 1
npm run dev

# Терминал 2
npm run bot:dev
```

---

## ✅ Готово!

### Что теперь?

**В веб-приложении:**
1. Откройте http://localhost:3000
2. Выберите товар
3. Нажмите "Купить"
4. Введите User ID: `1`
5. Введите купон: `SALE20`
6. Протестируйте оплату

**В Telegram боте:**
1. Найдите вашего бота
2. Отправьте `/start`
3. Нажмите "🛍️ Магазин"
4. Выберите товар
5. Нажмите "💳 Купить"
6. Используйте купон: `/coupon SALE20`

---

## 🎁 Тестовые данные

После `npm run db:seed` доступно:

### Пользователи:
- User ID: 1 (Иван Иванов)
- User ID: 2 (Петр Петров, реферал User 1)

### Товары (5 активных):
- VIP подписка - 500₽
- Премиум доступ - 3600₽
- Книга "Успех" - 299₽
- Видеокурс - 1999₽
- Консультация - 2500₽

### Купоны:
- `SALE20` - скидка 20%
- `WELCOME100` - скидка 100₽
- `MEGA50` - скидка 50%
- `VIP500` - скидка 500₽

---

## 🔧 Настройка YooMoney (для реальных платежей)

### 1. Получите кошелек:

1. Зарегистрируйтесь на https://yoomoney.ru
2. Скопируйте номер кошелька (например: `410011234567890`)
3. Добавьте в `.env` → `YOOMONEY_WALLET`

### 2. Настройте webhook:

1. Перейдите в **Настройки** → **HTTP-уведомления**
2. URL: `http://localhost:3000/api/payment/yoomoney` (для теста с ngrok)
3. Секрет: (из `.env` → `YOOMONEY_NOTIFICATION_SECRET`)
4. События: **Входящие переводы**
5. Сохраните

> 💡 **Для локальной разработки используйте ngrok:**
> ```bash
> npm install -g ngrok
> ngrok http 3000
> ```
> Используйте HTTPS URL от ngrok для webhook

---

## 📚 Дополнительная документация

### По мере изучения:

1. **[DOCS_INDEX.md](./DOCS_INDEX.md)** - Навигатор
2. **[README.ru.md](./README.ru.md)** - Обзор проекта
3. **[TELEGRAM_BOT.md](./TELEGRAM_BOT.md)** - Документация бота
4. **[FUNCTIONS.md](./FUNCTIONS.md)** - Техническая документация
5. **[DEPLOY.md](./DEPLOY.md)** - Развертывание

### Шпаргалки:

- **[CHEATSHEET.md](./CHEATSHEET.md)** - Команды и примеры
- **[FINAL_SUMMARY.md](./FINAL_SUMMARY.md)** - Итоговая сводка

---

## 🐛 Решение проблем

### Бот не отвечает?

```bash
# Проверьте токен
curl https://api.telegram.org/bot<TOKEN>/getMe

# Проверьте логи
npm run bot:dev
```

### БД не подключается?

```bash
# Проверьте PostgreSQL
psql -U postgres -c "SELECT 1"

# Создайте БД заново
dropdb app_db
createdb app_db
npm run db:push
npm run db:seed
```

### Веб-приложение не открывается?

```bash
# Проверьте порт
lsof -i :3000

# Перезапустите
npm run dev
```

---

## 🚀 Production deployment

Когда будете готовы к production:

```bash
# Соберите приложение
npm run build

# Запустите production сервер
npm start

# Запустите бота
npm run bot
```

Подробная инструкция: **[DEPLOY.md](./DEPLOY.md)**

---

## 💡 Полезные команды

```bash
# Разработка
npm run dev              # Веб (с hot-reload)
npm run bot:dev          # Бот (с авто-перезагрузкой)

# Production
npm run build            # Сборка
npm start                # Веб сервер
npm run bot              # Бот

# База данных
npm run db:push          # Применить схему
npm run db:seed          # Тестовые данные

# Проверки
npm run typecheck        # TypeScript
npm run lint             # ESLint
```

---

## 🎯 Следующие шаги

1. ✅ Запустили проект
2. → Изучите [README.ru.md](./README.ru.md)
3. → Почитайте [TELEGRAM_BOT.md](./TELEGRAM_BOT.md)
4. → Настройте реальный YooMoney webhook
5. → Добавьте свои товары
6. → Запустите рекламу
7. → Начните продавать! 🎉

---

**Нужна помощь?** Откройте [DOCS_INDEX.md](./DOCS_INDEX.md) для навигации по документации.

**Версия:** 1.0.0  
**Дата:** 15 января 2026

⚡ **Хорошего старта!**
