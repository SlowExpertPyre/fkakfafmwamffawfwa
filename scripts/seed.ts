import { db } from '../src/db';
import { products, coupons, users, referralLinks, referralBalances } from '../src/db/schema';

/**
 * Скрипт для заполнения базы данных тестовыми данными
 * Запуск: npx tsx scripts/seed.ts
 */

async function seed() {
  console.log('🌱 Заполнение базы данных тестовыми данными...\n');

  try {
    // 1. Создаем тестовых пользователей
    console.log('👤 Создание пользователей...');
    const [user1] = await db
      .insert(users)
      .values({
        telegramId: '123456789',
        username: 'testuser',
        firstName: 'Иван',
        lastName: 'Иванов',
      })
      .returning();
    console.log(`✅ Создан пользователь: ${user1.firstName} (ID: ${user1.id})`);

    const [user2] = await db
      .insert(users)
      .values({
        telegramId: '987654321',
        username: 'referraluser',
        firstName: 'Петр',
        lastName: 'Петров',
        referredBy: user1.id,
      })
      .returning();
    console.log(`✅ Создан пользователь: ${user2.firstName} (ID: ${user2.id})`);

    // 2. Создаем реферальные ссылки
    console.log('\n🔗 Создание реферальных ссылок...');
    await db.insert(referralLinks).values({
      userId: user1.id,
      code: 'ABC123',
      clickCount: 5,
    });
    console.log('✅ Создана реферальная ссылка для пользователя 1');

    // 3. Создаем балансы рефералов
    console.log('\n💰 Создание балансов...');
    await db.insert(referralBalances).values({
      userId: user1.id,
      balanceRub: '1000.00',
      totalEarned: '2500.00',
      totalPurchases: '5000.00',
      commissionPercent: 40,
    });
    console.log('✅ Создан баланс для пользователя 1');

    await db.insert(referralBalances).values({
      userId: user2.id,
      balanceRub: '0.00',
      totalEarned: '0.00',
      totalPurchases: '0.00',
      commissionPercent: 40,
    });
    console.log('✅ Создан баланс для пользователя 2');

    // 4. Создаем товары
    console.log('\n🛍️ Создание товаров...');
    
    const [product1] = await db
      .insert(products)
      .values({
        name: 'VIP подписка на месяц',
        description: 'Получите полный доступ к закрытому VIP каналу на 30 дней. Эксклюзивный контент, личные консультации и специальные бонусы.',
        price: '500.00',
        productType: 'invite_link',
        channelId: '@vip_channel',
        isActive: true,
      })
      .returning();
    console.log(`✅ Создан товар: ${product1.name} (${product1.price}₽)`);

    const [product2] = await db
      .insert(products)
      .values({
        name: 'Премиум доступ на год',
        description: 'Годовая подписка со скидкой 40%! Доступ ко всем материалам, индивидуальная поддержка и приоритетное обслуживание.',
        price: '3600.00',
        productType: 'invite_link',
        channelId: '@premium_channel',
        isActive: true,
      })
      .returning();
    console.log(`✅ Создан товар: ${product2.name} (${product2.price}₽)`);

    const [product3] = await db
      .insert(products)
      .values({
        name: 'Электронная книга "Успех"',
        description: 'Практическое руководство по достижению целей. PDF, 250 страниц. Мгновенная доставка после оплаты.',
        price: '299.00',
        productType: 'digital',
        digitalContent: 'Ссылка на скачивание: https://example.com/book.pdf',
        isActive: true,
      })
      .returning();
    console.log(`✅ Создан товар: ${product3.name} (${product3.price}₽)`);

    const [product4] = await db
      .insert(products)
      .values({
        name: 'Видеокурс "Профессионал"',
        description: '50 уроков, 20 часов видео. Полный курс от начального до продвинутого уровня. Сертификат по окончании.',
        price: '1999.00',
        productType: 'digital',
        digitalContent: 'Доступ к платформе: https://courses.example.com',
        isActive: true,
      })
      .returning();
    console.log(`✅ Создан товар: ${product4.name} (${product4.price}₽)`);

    const [product5] = await db
      .insert(products)
      .values({
        name: 'Консультация 1 час',
        description: 'Персональная онлайн консультация с экспертом. Zoom или Telegram. Запись беседы в подарок.',
        price: '2500.00',
        productType: 'digital',
        digitalContent: 'Свяжитесь с нами для записи: @consultant',
        isActive: true,
      })
      .returning();
    console.log(`✅ Создан товар: ${product5.name} (${product5.price}₽)`);

    // Неактивный товар для теста
    await db.insert(products).values({
      name: 'Тестовый товар (неактивен)',
      description: 'Этот товар не отображается в каталоге',
      price: '100.00',
      productType: 'digital',
      isActive: false,
    });
    console.log('✅ Создан неактивный товар');

    // 5. Создаем купоны
    console.log('\n🎟️ Создание купонов...');

    const [coupon1] = await db
      .insert(coupons)
      .values({
        code: 'SALE20',
        discountType: 'percent',
        discountPercent: 20,
        maxDiscountAmount: '500.00',
        limitType: 'activations',
        usageLimit: 100,
        usageCount: 0,
        isActive: true,
      })
      .returning();
    console.log(`✅ Создан купон: ${coupon1.code} (20% скидка)`);

    const [coupon2] = await db
      .insert(coupons)
      .values({
        code: 'WELCOME100',
        discountType: 'fixed',
        discountAmount: '100.00',
        limitType: 'activations',
        usageLimit: 1000,
        usageCount: 0,
        isActive: true,
      })
      .returning();
    console.log(`✅ Создан купон: ${coupon2.code} (фиксированная скидка 100₽)`);

    const [coupon3] = await db
      .insert(coupons)
      .values({
        code: 'MEGA50',
        discountType: 'percent',
        discountPercent: 50,
        maxDiscountAmount: '1000.00',
        limitType: 'activations',
        usageLimit: 10,
        usageCount: 0,
        isActive: true,
        expiresAt: new Date('2026-12-31'),
      })
      .returning();
    console.log(`✅ Создан купон: ${coupon3.code} (50% скидка, истекает 31.12.2026)`);

    const [coupon4] = await db
      .insert(coupons)
      .values({
        code: 'VIP500',
        discountType: 'fixed',
        discountAmount: '500.00',
        limitType: 'activations',
        usageLimit: 50,
        usageCount: 0,
        isActive: true,
      })
      .returning();
    console.log(`✅ Создан купон: ${coupon4.code} (фиксированная скидка 500₽)`);

    // Неактивный купон
    await db.insert(coupons).values({
      code: 'EXPIRED',
      discountType: 'percent',
      discountPercent: 30,
      isActive: false,
    });
    console.log('✅ Создан неактивный купон');

    console.log('\n✨ База данных успешно заполнена!');
    console.log('\n📊 Статистика:');
    console.log(`   - Пользователей: 2`);
    console.log(`   - Товаров: 6 (5 активных)`);
    console.log(`   - Купонов: 5 (4 активных)`);
    console.log('\n💡 Попробуйте:');
    console.log(`   - Перейдите на http://localhost:3000`);
    console.log(`   - Используйте купон: SALE20, WELCOME100, MEGA50, или VIP500`);
    console.log(`   - User ID для теста: ${user1.id} или ${user2.id}`);
    console.log('');
  } catch (error) {
    console.error('❌ Ошибка при заполнении базы:', error);
    process.exit(1);
  }

  process.exit(0);
}

seed();
