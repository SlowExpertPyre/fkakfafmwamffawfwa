import { db } from "@/db";
import { products } from "@/db/schema";
import { eq } from "drizzle-orm";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  // Получаем активные товары
  const activeProducts = await db
    .select()
    .from(products)
    .where(eq(products.isActive, true));

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-indigo-600">💳 ЮMoney Shop</h1>
            <nav className="space-x-4">
              <Link href="/orders" className="text-gray-600 hover:text-indigo-600">
                Мои заказы
              </Link>
              <Link href="/docs" className="text-gray-600 hover:text-indigo-600">
                Документация
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Магазин с оплатой через ЮMoney
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            Быстрые и безопасные платежи через ЮMoney (YooMoney)
          </p>
          <div className="flex justify-center gap-4 mb-12">
            <div className="bg-white rounded-lg p-4 shadow-md">
              <div className="text-3xl mb-2">💰</div>
              <div className="text-sm text-gray-600">Реферальная программа</div>
            </div>
            <div className="bg-white rounded-lg p-4 shadow-md">
              <div className="text-3xl mb-2">🎟️</div>
              <div className="text-sm text-gray-600">Система купонов</div>
            </div>
            <div className="bg-white rounded-lg p-4 shadow-md">
              <div className="text-3xl mb-2">⚡</div>
              <div className="text-sm text-gray-600">Мгновенная доставка</div>
            </div>
          </div>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {activeProducts.length === 0 ? (
            <div className="col-span-full text-center py-12">
              <p className="text-gray-500 text-lg">Товары пока не добавлены</p>
            </div>
          ) : (
            activeProducts.map((product) => (
              <div
                key={product.id}
                className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-shadow"
              >
                <div className="h-48 bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center">
                  <div className="text-6xl">🎁</div>
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    {product.name}
                  </h3>
                  <p className="text-gray-600 mb-4 line-clamp-2">
                    {product.description || 'Описание отсутствует'}
                  </p>
                  <div className="flex justify-between items-center">
                    <span className="text-2xl font-bold text-indigo-600">
                      {parseFloat(product.price).toFixed(2)} ₽
                    </span>
                    <Link
                      href={`/product/${product.id}`}
                      className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
                    >
                      Купить
                    </Link>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Features Section */}
      <section className="bg-white py-16 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h3 className="text-3xl font-bold text-center text-gray-900 mb-12">
            Почему выбирают нас?
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="text-5xl mb-4">🔒</div>
              <h4 className="text-xl font-semibold mb-2">Безопасность</h4>
              <p className="text-gray-600">
                Все платежи защищены и обрабатываются через официальное API ЮMoney
              </p>
            </div>
            <div className="text-center">
              <div className="text-5xl mb-4">⚡</div>
              <h4 className="text-xl font-semibold mb-2">Быстро</h4>
              <p className="text-gray-600">
                Автоматическая доставка товара сразу после подтверждения оплаты
              </p>
            </div>
            <div className="text-center">
              <div className="text-5xl mb-4">💎</div>
              <h4 className="text-xl font-semibold mb-2">Выгодно</h4>
              <p className="text-gray-600">
                Реферальная программа с комиссией до 55% и система купонов
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-8 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-gray-400">
            © 2026 ЮMoney Shop. Интеграция с YooMoney (ЮMoney) для приема платежей.
          </p>
        </div>
      </footer>
    </main>
  );
}
