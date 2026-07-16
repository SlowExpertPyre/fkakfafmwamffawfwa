# 🚀 Руководство по развертыванию

Полное руководство по деплою веб-приложения и Telegram бота на production сервер.

---

## 📋 Содержание

1. [Подготовка](#подготовка)
2. [Развертывание веб-приложения](#развертывание-веб-приложения)
3. [Развертывание Telegram бота](#развертывание-telegram-бота)
4. [Настройка базы данных](#настройка-базы-данных)
5. [Настройка webhook YooMoney](#настройка-webhook-yoomoney)
6. [Мониторинг и логи](#мониторинг-и-логи)
7. [Резервное копирование](#резервное-копирование)

---

## 1. Подготовка

### Требования:

- ✅ VPS/сервер с Ubuntu 20.04+ или CentOS 8+
- ✅ Node.js 18+
- ✅ PostgreSQL 14+
- ✅ Nginx (для веб-приложения)
- ✅ PM2 (для управления процессами)
- ✅ Домен с SSL сертификатом (Let's Encrypt)

### Создание пользователя

```bash
# Подключитесь к серверу
ssh root@your-server-ip

# Создайте пользователя
adduser yoomoney
usermod -aG sudo yoomoney

# Переключитесь на пользователя
su - yoomoney
```

### Установка зависимостей

```bash
# Обновление системы
sudo apt update && sudo apt upgrade -y

# Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# PostgreSQL
sudo apt install -y postgresql postgresql-contrib

# Nginx
sudo apt install -y nginx

# PM2
sudo npm install -g pm2

# Certbot (для SSL)
sudo apt install -y certbot python3-certbot-nginx
```

---

## 2. Развертывание веб-приложения

### Шаг 1: Клонирование проекта

```bash
cd ~
git clone https://github.com/your-username/yoomoney-shop.git
cd yoomoney-shop
```

### Шаг 2: Установка зависимостей

```bash
npm install
```

### Шаг 3: Настройка переменных окружения

```bash
cp .env.example .env
nano .env
```

Заполните:

```env
DATABASE_URL=postgresql://yoomoney:PASSWORD@localhost:5432/yoomoney_db
YOOMONEY_WALLET=410011234567890
YOOMONEY_NOTIFICATION_SECRET=your-super-secret-key-12345
TELEGRAM_BOT_TOKEN=123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11
TELEGRAM_BOT_USERNAME=your_bot_username
NEXT_PUBLIC_BASE_URL=https://yourdomain.com
```

### Шаг 4: Сборка приложения

```bash
npm run build
```

### Шаг 5: Запуск через PM2

```bash
# Запуск веб-приложения
pm2 start npm --name "yoomoney-web" -- start

# Проверка статуса
pm2 status

# Автозапуск при перезагрузке
pm2 startup
pm2 save
```

### Шаг 6: Настройка Nginx

```bash
sudo nano /etc/nginx/sites-available/yoomoney
```

Содержимое:

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Увеличенные таймауты для webhook
    location /api/payment/ {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}
```

Активируйте конфигурацию:

```bash
sudo ln -s /etc/nginx/sites-available/yoomoney /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### Шаг 7: Получение SSL сертификата

```bash
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

Следуйте инструкциям Certbot. Сертификат обновится автоматически.

---

## 3. Развертывание Telegram бота

### Шаг 1: Создание бота

1. Откройте [@BotFather](https://t.me/BotFather) в Telegram
2. Отправьте `/newbot`
3. Следуйте инструкциям
4. Скопируйте токен бота
5. Добавьте токен в `.env`

### Шаг 2: Запуск бота через PM2

```bash
cd ~/yoomoney-shop

# Запуск бота
pm2 start npm --name "yoomoney-bot" -- run bot

# Проверка статуса
pm2 status

# Логи бота
pm2 logs yoomoney-bot

# Сохранение конфигурации
pm2 save
```

### Шаг 3: Мониторинг бота

```bash
# Просмотр логов в реальном времени
pm2 logs yoomoney-bot --lines 100

# Перезапуск бота
pm2 restart yoomoney-bot

# Остановка бота
pm2 stop yoomoney-bot
```

---

## 4. Настройка базы данных

### Шаг 1: Создание базы данных

```bash
# Переключитесь на пользователя postgres
sudo -u postgres psql

# Выполните команды
CREATE DATABASE yoomoney_db;
CREATE USER yoomoney WITH ENCRYPTED PASSWORD 'your-strong-password';
GRANT ALL PRIVILEGES ON DATABASE yoomoney_db TO yoomoney;
\q
```

### Шаг 2: Применение схемы

```bash
cd ~/yoomoney-shop

# Применить схему
npm run db:push

# Заполнить тестовыми данными (опционально)
npm run db:seed
```

### Шаг 3: Настройка резервного копирования

```bash
# Создайте скрипт бэкапа
nano ~/backup-db.sh
```

Содержимое:

```bash
#!/bin/bash
BACKUP_DIR="/home/yoomoney/backups"
DATE=$(date +%Y%m%d_%H%M%S)
FILENAME="yoomoney_db_$DATE.sql.gz"

mkdir -p $BACKUP_DIR

# Создание бэкапа
pg_dump -U yoomoney yoomoney_db | gzip > $BACKUP_DIR/$FILENAME

# Удаление бэкапов старше 30 дней
find $BACKUP_DIR -name "*.sql.gz" -mtime +30 -delete

echo "Backup created: $FILENAME"
```

Сделайте скрипт исполняемым:

```bash
chmod +x ~/backup-db.sh
```

Добавьте в cron (ежедневно в 2:00):

```bash
crontab -e

# Добавьте строку:
0 2 * * * /home/yoomoney/backup-db.sh >> /home/yoomoney/backup.log 2>&1
```

---

## 5. Настройка webhook YooMoney

### Шаг 1: Проверка доступности

Убедитесь, что ваш webhook URL доступен:

```bash
curl https://yourdomain.com/api/payment/yoomoney
```

Должен вернуть ошибку 400 (это нормально для GET запроса).

### Шаг 2: Настройка в YooMoney

1. Войдите на https://yoomoney.ru
2. Перейдите в **Настройки** → **HTTP-уведомления**
3. Включите уведомления
4. URL: `https://yourdomain.com/api/payment/yoomoney`
5. Секрет: (из `.env` → `YOOMONEY_NOTIFICATION_SECRET`)
6. События: **Входящие переводы**
7. Сохраните

### Шаг 3: Тестирование

YooMoney может отправить тестовое уведомление. Проверьте логи:

```bash
pm2 logs yoomoney-web | grep "YooMoney"
```

---

## 6. Мониторинг и логи

### PM2 Dashboard

```bash
# Установка модуля мониторинга
pm2 install pm2-logrotate

# Настройка ротации логов
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 30

# Просмотр метрик
pm2 monit
```

### Логи веб-приложения

```bash
# Все логи
pm2 logs yoomoney-web

# Последние 100 строк
pm2 logs yoomoney-web --lines 100

# Только ошибки
pm2 logs yoomoney-web --err
```

### Логи Telegram бота

```bash
# Все логи
pm2 logs yoomoney-bot

# В реальном времени
pm2 logs yoomoney-bot --lines 0
```

### Логи Nginx

```bash
# Access логи
sudo tail -f /var/log/nginx/access.log

# Error логи
sudo tail -f /var/log/nginx/error.log
```

### Логи PostgreSQL

```bash
sudo tail -f /var/log/postgresql/postgresql-14-main.log
```

---

## 7. Резервное копирование

### База данных

Автоматическое резервное копирование настроено в разделе 4.

Восстановление из бэкапа:

```bash
# Остановите бота и веб-приложение
pm2 stop all

# Восстановите БД
gunzip -c /home/yoomoney/backups/yoomoney_db_XXXXXX.sql.gz | psql -U yoomoney yoomoney_db

# Запустите приложения
pm2 start all
```

### Код приложения

```bash
# Создайте бэкап кода
tar -czf ~/yoomoney-backup-$(date +%Y%m%d).tar.gz ~/yoomoney-shop

# Для восстановления
tar -xzf ~/yoomoney-backup-XXXXXX.tar.gz -C ~/
```

---

## 🔧 Обновление приложения

### Обновление кода

```bash
cd ~/yoomoney-shop

# Остановите приложения
pm2 stop all

# Обновите код
git pull origin main

# Установите зависимости
npm install

# Примените изменения БД (если есть)
npm run db:push

# Соберите приложение
npm run build

# Запустите приложения
pm2 start all

# Проверьте статус
pm2 status
```

### Откат к предыдущей версии

```bash
cd ~/yoomoney-shop

# Просмотр истории коммитов
git log --oneline

# Откат к определенному коммиту
git checkout <commit-hash>

# Переустановка зависимостей
npm install

# Сборка и запуск
npm run build
pm2 restart all
```

---

## 🐛 Решение проблем

### Веб-приложение не отвечает

```bash
# Проверьте статус PM2
pm2 status

# Перезапустите приложение
pm2 restart yoomoney-web

# Проверьте логи
pm2 logs yoomoney-web --err

# Проверьте Nginx
sudo nginx -t
sudo systemctl status nginx
```

### Telegram бот не отвечает

```bash
# Проверьте статус
pm2 status

# Проверьте логи
pm2 logs yoomoney-bot

# Проверьте токен
curl https://api.telegram.org/bot<TOKEN>/getMe

# Перезапустите бота
pm2 restart yoomoney-bot
```

### Webhook не работает

```bash
# Проверьте доступность
curl -X POST https://yourdomain.com/api/payment/yoomoney

# Проверьте SSL
curl -I https://yourdomain.com

# Проверьте логи
pm2 logs yoomoney-web | grep "payment"

# Проверьте настройки YooMoney
# URL должен быть HTTPS!
```

### База данных недоступна

```bash
# Проверьте статус PostgreSQL
sudo systemctl status postgresql

# Перезапустите PostgreSQL
sudo systemctl restart postgresql

# Проверьте подключение
psql -U yoomoney -d yoomoney_db -c "SELECT 1"

# Проверьте логи
sudo tail -f /var/log/postgresql/postgresql-14-main.log
```

---

## 📊 Чек-лист развертывания

### Перед запуском:

- [ ] Создан VPS/сервер
- [ ] Установлены все зависимости
- [ ] Настроен домен и DNS
- [ ] Получен SSL сертификат
- [ ] Создана база данных
- [ ] Заполнены переменные окружения
- [ ] Настроен Nginx
- [ ] Запущен веб-сервер через PM2
- [ ] Создан Telegram бот через @BotFather
- [ ] Запущен бот через PM2
- [ ] Настроен webhook в YooMoney
- [ ] Проведен тестовый платеж
- [ ] Настроено резервное копирование
- [ ] Настроен мониторинг

### После запуска:

- [ ] Проверены логи веб-приложения
- [ ] Проверены логи бота
- [ ] Проверена работа webhook
- [ ] Проверена работа купонов
- [ ] Проверена реферальная система
- [ ] Проверен вывод средств
- [ ] Настроены алерты на ошибки
- [ ] Документация обновлена

---

## 🎉 Готово!

Ваше приложение развернуто и готово к работе!

### Полезные команды:

```bash
# Статус всех сервисов
pm2 status

# Логи в реальном времени
pm2 logs --lines 50

# Перезапуск всех сервисов
pm2 restart all

# Информация о системе
pm2 monit

# Очистка логов
pm2 flush
```

### Поддержка:

- 📖 [FUNCTIONS.md](./FUNCTIONS.md) - Техническая документация
- 🚀 [INTEGRATION_GUIDE.md](./INTEGRATION_GUIDE.md) - Руководство по интеграции
- 🤖 [TELEGRAM_BOT.md](./TELEGRAM_BOT.md) - Документация бота
- 📋 [CHEATSHEET.md](./CHEATSHEET.md) - Шпаргалка

---

**Версия:** 1.0.0  
**Дата:** 15 января 2026  
**Статус:** ✅ Production Ready

🚀 **Хорошей торговли!**
