import Link from 'next/link';

export default function DocsPage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Link href="/" className="text-indigo-600 hover:underline">
            ← Назад на главную
          </Link>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-2xl shadow-xl p-8 md:p-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-6">
            📚 Документация API
          </h1>
          
          <p className="text-lg text-gray-600 mb-8">
            Полная документация по интеграции платежей через ЮMoney (YooMoney) и всем функциям системы.
          </p>

          {/* Quick Links */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-12">
            <a
              href="#integration"
              className="p-6 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors"
            >
              <h3 className="text-xl font-semibold text-indigo-900 mb-2">
                🔌 Интеграция YooMoney
              </h3>
              <p className="text-indigo-700">
                Как настроить прием платежей
              </p>
            </a>
            
            <a
              href="#api"
              className="p-6 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors"
            >
              <h3 className="text-xl font-semibold text-purple-900 mb-2">
                🚀 API Endpoints
              </h3>
              <p className="text-purple-700">
                Справочник по API
              </p>
            </a>
            
            <a
              href="#referrals"
              className="p-6 bg-green-50 rounded-lg hover:bg-green-100 transition-colors"
            >
              <h3 className="text-xl font-semibold text-green-900 mb-2">
                💰 Реферальная система
              </h3>
              <p className="text-green-700">
                Как работают рефералы
              </p>
            </a>
            
            <a
              href="#coupons"
              className="p-6 bg-orange-50 rounded-lg hover:bg-orange-100 transition-colors"
            >
              <h3 className="text-xl font-semibold text-orange-900 mb-2">
                🎟️ Купоны и скидки
              </h3>
              <p className="text-orange-700">
                Система промокодов
              </p>
            </a>
          </div>

          {/* Integration Section */}
          <section id="integration" className="mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              🔌 Интеграция с YooMoney
            </h2>
            
            <div className="bg-gray-50 rounded-lg p-6 mb-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                1. Настройка переменных окружения
              </h3>
              <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
{`# .env
YOOMONEY_WALLET=410011234567890
YOOMONEY_NOTIFICATION_SECRET=your-secret-key
NEXT_PUBLIC_BASE_URL=https://yourdomain.com`}
              </pre>
            </div>

            <div className="bg-gray-50 rounded-lg p-6 mb-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                2. Настройка webhook в YooMoney
              </h3>
              <ol className="list-decimal list-inside space-y-2 text-gray-700">
                <li>Войдите в настройки кошелька на yoomoney.ru</li>
                <li>Перейдите в раздел &quot;HTTP-уведомления&quot;</li>
                <li>Укажите URL: <code className="bg-gray-200 px-2 py-1 rounded">https://yourdomain.com/api/payment/yoomoney</code></li>
                <li>Установите секретный ключ (notification_secret)</li>
                <li>Сохраните настройки</li>
              </ol>
            </div>

            <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mb-6">
              <p className="text-blue-900">
                <strong>Важно:</strong> Webhook URL должен быть доступен по HTTPS. YooMoney не отправляет уведомления на HTTP endpoints.
              </p>
            </div>
          </section>

          {/* API Section */}
          <section id="api" className="mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              🚀 API Endpoints
            </h2>

            <div className="space-y-6">
              {/* Create Payment */}
              <div className="border border-gray-200 rounded-lg p-6">
                <div className="flex items-center gap-3 mb-4">
                  <span className="bg-green-600 text-white px-3 py-1 rounded font-mono text-sm">
                    POST
                  </span>
                  <code className="text-lg font-mono">/api/payment/create</code>
                </div>
                
                <p className="text-gray-700 mb-4">
                  Создает новый заказ и возвращает URL для оплаты через YooMoney.
                </p>

                <h4 className="font-semibold text-gray-900 mb-2">Request Body:</h4>
                <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto mb-4">
{`{
  "userId": 1,
  "productId": 5,
  "paymentMethod": "yoomoney",
  "couponCode": "SALE20"  // опционально
}`}
                </pre>

                <h4 className="font-semibold text-gray-900 mb-2">Response:</h4>
                <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
{`{
  "success": true,
  "orderId": 123,
  "amount": 450.00,
  "discountAmount": 50.00,
  "paymentUrl": "https://yoomoney.ru/quickpay/confirm.xml?..."
}`}
                </pre>
              </div>

              {/* YooMoney Webhook */}
              <div className="border border-gray-200 rounded-lg p-6">
                <div className="flex items-center gap-3 mb-4">
                  <span className="bg-green-600 text-white px-3 py-1 rounded font-mono text-sm">
                    POST
                  </span>
                  <code className="text-lg font-mono">/api/payment/yoomoney</code>
                </div>
                
                <p className="text-gray-700 mb-4">
                  Webhook для обработки уведомлений от YooMoney о поступивших платежах.
                </p>

                <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4">
                  <p className="text-yellow-900">
                    <strong>Примечание:</strong> Этот endpoint вызывается автоматически сервисом YooMoney. Он проверяет SHA-1 подпись и обрабатывает платеж.
                  </p>
                </div>
              </div>

              {/* Get Product */}
              <div className="border border-gray-200 rounded-lg p-6">
                <div className="flex items-center gap-3 mb-4">
                  <span className="bg-blue-600 text-white px-3 py-1 rounded font-mono text-sm">
                    GET
                  </span>
                  <code className="text-lg font-mono">/api/products/[id]</code>
                </div>
                
                <p className="text-gray-700 mb-4">
                  Получает информацию о товаре по ID.
                </p>

                <h4 className="font-semibold text-gray-900 mb-2">Response:</h4>
                <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
{`{
  "id": 1,
  "name": "VIP подписка",
  "description": "Доступ к закрытому каналу",
  "price": "500.00",
  "productType": "invite_link",
  "isActive": true
}`}
                </pre>
              </div>

              {/* Get Order */}
              <div className="border border-gray-200 rounded-lg p-6">
                <div className="flex items-center gap-3 mb-4">
                  <span className="bg-blue-600 text-white px-3 py-1 rounded font-mono text-sm">
                    GET
                  </span>
                  <code className="text-lg font-mono">/api/orders/[id]</code>
                </div>
                
                <p className="text-gray-700 mb-4">
                  Получает информацию о заказе с данными товара.
                </p>

                <h4 className="font-semibold text-gray-900 mb-2">Response:</h4>
                <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
{`{
  "id": 123,
  "userId": 1,
  "productName": "VIP подписка",
  "amount": "450.00",
  "status": "paid",
  "couponCode": "SALE20",
  "discountAmount": "50.00",
  "paidAt": "2026-01-15T10:05:00Z"
}`}
                </pre>
              </div>
            </div>
          </section>

          {/* Referrals Section */}
          <section id="referrals" className="mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              💰 Реферальная система
            </h2>

            <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg p-6 mb-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                Как это работает?
              </h3>
              <ol className="list-decimal list-inside space-y-3 text-gray-700">
                <li>Пользователь получает уникальную реферальную ссылку</li>
                <li>Делится ссылкой с друзьями</li>
                <li>Друзья регистрируются по ссылке</li>
                <li>При покупке друга, реферер получает комиссию</li>
                <li>Комиссия автоматически начисляется на баланс</li>
              </ol>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="bg-white border-2 border-purple-200 rounded-lg p-6">
                <h4 className="text-lg font-semibold text-purple-900 mb-3">
                  Уровни комиссии
                </h4>
                <ul className="space-y-2 text-gray-700">
                  <li>📊 0 - 10,000₽ → <strong>40%</strong></li>
                  <li>📈 10,000 - 50,000₽ → <strong>45%</strong></li>
                  <li>🚀 50,000 - 100,000₽ → <strong>50%</strong></li>
                  <li>💎 100,000₽+ → <strong>55%</strong></li>
                </ul>
              </div>

              <div className="bg-white border-2 border-green-200 rounded-lg p-6">
                <h4 className="text-lg font-semibold text-green-900 mb-3">
                  Вывод средств
                </h4>
                <ul className="space-y-2 text-gray-700">
                  <li>💵 Минимальная сумма: <strong>100₽</strong></li>
                  <li>💱 Конвертация в USDT</li>
                  <li>⚡ Быстрая обработка</li>
                  <li>🔒 Безопасные транзакции</li>
                </ul>
              </div>
            </div>
          </section>

          {/* Coupons Section */}
          <section id="coupons" className="mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              🎟️ Купоны и скидки
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="bg-orange-50 rounded-lg p-6">
                <h4 className="text-lg font-semibold text-orange-900 mb-3">
                  Процентные купоны
                </h4>
                <p className="text-orange-800 mb-3">
                  Скидка в процентах от стоимости товара.
                </p>
                <div className="bg-white rounded p-3">
                  <code className="text-sm">
                    SALE20 = 20% скидка<br />
                    MEGA50 = 50% скидка
                  </code>
                </div>
              </div>

              <div className="bg-blue-50 rounded-lg p-6">
                <h4 className="text-lg font-semibold text-blue-900 mb-3">
                  Фиксированные купоны
                </h4>
                <p className="text-blue-800 mb-3">
                  Скидка на фиксированную сумму.
                </p>
                <div className="bg-white rounded p-3">
                  <code className="text-sm">
                    WELCOME100 = -100₽<br />
                    GIFT500 = -500₽
                  </code>
                </div>
              </div>
            </div>

            <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4">
              <p className="text-yellow-900">
                <strong>Лимиты:</strong> Каждый купон может иметь ограничение по количеству использований или максимальной сумме скидки.
              </p>
            </div>
          </section>

          {/* Security Section */}
          <section className="mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              🔒 Безопасность
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gray-50 rounded-lg p-6">
                <div className="text-3xl mb-3">🔐</div>
                <h4 className="font-semibold text-gray-900 mb-2">
                  SHA-1 подпись
                </h4>
                <p className="text-gray-700 text-sm">
                  Все уведомления от YooMoney проверяются с помощью SHA-1 хеша
                </p>
              </div>

              <div className="bg-gray-50 rounded-lg p-6">
                <div className="text-3xl mb-3">🛡️</div>
                <h4 className="font-semibold text-gray-900 mb-2">
                  HTTPS Only
                </h4>
                <p className="text-gray-700 text-sm">
                  Все webhook endpoints работают только по защищенному протоколу
                </p>
              </div>

              <div className="bg-gray-50 rounded-lg p-6">
                <div className="text-3xl mb-3">💾</div>
                <h4 className="font-semibold text-gray-900 mb-2">
                  Drizzle ORM
                </h4>
                <p className="text-gray-700 text-sm">
                  Автоматическая защита от SQL инъекций
                </p>
              </div>
            </div>
          </section>

          {/* Full Documentation */}
          <section className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl p-8 text-white">
            <h2 className="text-2xl font-bold mb-4">
              📖 Полная документация
            </h2>
            <p className="mb-6 text-indigo-100">
              Детальное описание всех функций, таблиц базы данных, и примеры использования доступны в файле FUNCTIONS.md
            </p>
            <a
              href="https://github.com/yourusername/yourrepo/blob/main/FUNCTIONS.md"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block bg-white text-indigo-600 px-6 py-3 rounded-lg font-semibold hover:bg-indigo-50 transition-colors"
            >
              Открыть FUNCTIONS.md на GitHub →
            </a>
          </section>
        </div>
      </div>
    </main>
  );
}
