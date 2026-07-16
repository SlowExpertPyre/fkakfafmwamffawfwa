import { Telegraf, Markup } from 'telegraf';
import { message } from 'telegraf/filters';
import { db } from '../db';
import { users, products, orders, coupons, referralLinks, referralBalances, withdrawalRequests } from '../db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { createYooMoneyPaymentUrl, formatYooMoneyAmount } from '../lib/yoomoney';

const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN || '');

// Состояния пользователя
const userStates = new Map<number, any>();

// Middleware для получения или создания пользователя
bot.use(async (ctx, next) => {
  if (!ctx.from) return next();
  
  const telegramId = ctx.from.id.toString();
  let [user] = await db
    .select()
    .from(users)
    .where(eq(users.telegramId, telegramId))
    .limit(1);

  if (!user) {
    // Проверяем реферальный код
    let referrerId: number | undefined;
    if (ctx.message && 'text' in ctx.message) {
      const text = ctx.message.text;
      if (text.startsWith('/start ref_')) {
        const code = text.split('ref_')[1];
        const [refLink] = await db
          .select()
          .from(referralLinks)
          .where(eq(referralLinks.code, code))
          .limit(1);
        
        if (refLink) {
          referrerId = refLink.userId;
          // Увеличиваем счетчик кликов
          await db
            .update(referralLinks)
            .set({ clickCount: refLink.clickCount + 1 })
            .where(eq(referralLinks.id, refLink.id));
        }
      }
    }

    // Создаем пользователя
    [user] = await db
      .insert(users)
      .values({
        telegramId,
        username: ctx.from.username,
        firstName: ctx.from.first_name,
        lastName: ctx.from.last_name,
        referredBy: referrerId,
      })
      .returning();

    // Создаем реферальную ссылку
    const code = `${user.id}_${Date.now().toString(36)}`;
    await db.insert(referralLinks).values({
      userId: user.id,
      code,
    });

    // Создаем баланс
    await db.insert(referralBalances).values({
      userId: user.id,
      balanceRub: '0',
      totalEarned: '0',
      totalPurchases: '0',
      commissionPercent: 40,
    });
  }

  ctx.state.user = user;
  return next();
});

// Команда /start
bot.command('start', async (ctx) => {
  const keyboard = Markup.inlineKeyboard([
    [Markup.button.callback('🛍️ Магазин', 'shop')],
    [
      Markup.button.callback('💰 Мой баланс', 'balance'),
      Markup.button.callback('📊 Статистика', 'stats'),
    ],
    [
      Markup.button.callback('🔗 Моя реф. ссылка', 'reflink'),
      Markup.button.callback('🏆 Топ рефералов', 'top'),
    ],
    [
      Markup.button.callback('🎟️ Ввести купон', 'coupon'),
      Markup.button.callback('💸 Вывести средства', 'withdraw'),
    ],
    [Markup.button.callback('ℹ️ Помощь', 'help')],
  ]);

  await ctx.reply(
    `👋 Привет, ${ctx.state.user.firstName || 'друг'}!\n\n` +
    `🎯 Добро пожаловать в магазин с оплатой через ЮMoney!\n\n` +
    `✨ Возможности:\n` +
    `• Покупка товаров с мгновенной доставкой\n` +
    `• Реферальная программа (до 55% комиссии)\n` +
    `• Система купонов и скидок\n` +
    `• Вывод заработанных средств в USDT\n\n` +
    `📱 Выберите действие:`,
    keyboard
  );
});

// Магазин
bot.action('shop', async (ctx) => {
  await ctx.answerCbQuery();
  
  const activeProducts = await db
    .select()
    .from(products)
    .where(eq(products.isActive, true));

  if (activeProducts.length === 0) {
    return ctx.reply(
      '🔍 Товары пока не добавлены.\n\nПопробуйте позже!',
      Markup.inlineKeyboard([
        [Markup.button.callback('« Назад', 'start')],
      ])
    );
  }

  let message = '🛍️ <b>Наш каталог:</b>\n\n';
  const buttons = [];

  for (const product of activeProducts) {
    message += `<b>${product.name}</b>\n`;
    message += `${product.description || 'Описание отсутствует'}\n`;
    message += `💰 Цена: <b>${parseFloat(product.price).toFixed(0)} ₽</b>\n\n`;
    
    buttons.push([
      Markup.button.callback(
        `🛒 ${product.name} - ${parseFloat(product.price).toFixed(0)}₽`,
        `product_${product.id}`
      ),
    ]);
  }

  buttons.push([Markup.button.callback('« Главное меню', 'start')]);

  await ctx.editMessageText(message, {
    parse_mode: 'HTML',
    ...Markup.inlineKeyboard(buttons),
  });
});

// Просмотр товара
bot.action(/^product_(\d+)$/, async (ctx) => {
  await ctx.answerCbQuery();
  
  const productId = parseInt(ctx.match[1]);
  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);

  if (!product) {
    return ctx.reply('❌ Товар не найден');
  }

  const message = 
    `📦 <b>${product.name}</b>\n\n` +
    `${product.description || 'Описание отсутствует'}\n\n` +
    `💰 Цена: <b>${parseFloat(product.price).toFixed(0)} ₽</b>\n\n` +
    `🎟️ Есть промокод? Введите его перед покупкой командой:\n` +
    `/coupon КОД`;

  await ctx.editMessageText(message, {
    parse_mode: 'HTML',
    ...Markup.inlineKeyboard([
      [Markup.button.callback('💳 Купить', `buy_${productId}`)],
      [
        Markup.button.callback('« Назад к магазину', 'shop'),
        Markup.button.callback('« Главное меню', 'start'),
      ],
    ]),
  });
});

// Покупка товара
bot.action(/^buy_(\d+)$/, async (ctx) => {
  await ctx.answerCbQuery();
  
  const productId = parseInt(ctx.match[1]);
  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);

  if (!product) {
    return ctx.reply('❌ Товар не найден');
  }

  let finalAmount = parseFloat(product.price);
  let discountAmount = 0;
  let appliedCouponCode: string | undefined;

  // Проверяем, есть ли сохраненный купон
  const state = userStates.get(ctx.from!.id);
  if (state?.couponCode) {
    const [coupon] = await db
      .select()
      .from(coupons)
      .where(eq(coupons.code, state.couponCode))
      .limit(1);

    if (coupon && coupon.isActive) {
      // Проверяем срок действия
      if (!coupon.expiresAt || new Date(coupon.expiresAt) >= new Date()) {
        // Проверяем лимит
        if (!coupon.usageLimit || coupon.usageCount < coupon.usageLimit) {
          // Вычисляем скидку
          if (coupon.discountType === 'percent' && coupon.discountPercent) {
            discountAmount = (finalAmount * coupon.discountPercent) / 100;
            if (coupon.maxDiscountAmount) {
              const maxDiscount = parseFloat(coupon.maxDiscountAmount);
              discountAmount = Math.min(discountAmount, maxDiscount);
            }
          } else if (coupon.discountType === 'fixed' && coupon.discountAmount) {
            discountAmount = parseFloat(coupon.discountAmount);
          }

          finalAmount -= discountAmount;
          appliedCouponCode = coupon.code;

          // Увеличиваем счетчик
          await db
            .update(coupons)
            .set({ usageCount: coupon.usageCount + 1 })
            .where(eq(coupons.id, coupon.id));
        }
      }
    }

    // Очищаем купон из состояния
    userStates.delete(ctx.from!.id);
  }

  // Создаем заказ
  const [order] = await db
    .insert(orders)
    .values({
      userId: ctx.state.user.id,
      productId: product.id,
      amount: finalAmount.toString(),
      paymentMethod: 'yoomoney',
      status: 'pending',
      couponCode: appliedCouponCode,
      discountAmount: discountAmount.toString(),
    })
    .returning();

  // Генерируем URL для оплаты
  const paymentUrl = createYooMoneyPaymentUrl({
    receiver: process.env.YOOMONEY_WALLET!,
    quickpay_form: 'shop',
    targets: `Оплата заказа #${order.id} - ${product.name}`,
    paymentType: 'PC',
    sum: formatYooMoneyAmount(finalAmount),
    label: order.id.toString(),
    successURL: `${process.env.NEXT_PUBLIC_BASE_URL}/payment/success?orderId=${order.id}`,
  });

  let message = `✅ <b>Заказ #${order.id} создан!</b>\n\n`;
  message += `📦 Товар: ${product.name}\n`;
  message += `💰 Сумма: <b>${finalAmount.toFixed(0)} ₽</b>\n`;
  
  if (discountAmount > 0) {
    message += `🎟️ Скидка по купону: -${discountAmount.toFixed(0)} ₽\n`;
  }
  
  message += `\n💳 Нажмите кнопку ниже для оплаты через ЮMoney:`;

  await ctx.editMessageText(message, {
    parse_mode: 'HTML',
    ...Markup.inlineKeyboard([
      [Markup.button.url('💳 Оплатить через ЮMoney', paymentUrl)],
      [Markup.button.callback('🔍 Проверить оплату', `check_${order.id}`)],
      [Markup.button.callback('« Главное меню', 'start')],
    ]),
  });
});

// Проверка оплаты
bot.action(/^check_(\d+)$/, async (ctx) => {
  await ctx.answerCbQuery();
  
  const orderId = parseInt(ctx.match[1]);
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  if (!order) {
    return ctx.reply('❌ Заказ не найден');
  }

  if (order.status === 'paid' || order.status === 'delivered') {
    await ctx.editMessageText(
      `✅ <b>Заказ #${orderId} оплачен!</b>\n\n` +
      `Спасибо за покупку! 🎉`,
      {
        parse_mode: 'HTML',
        ...Markup.inlineKeyboard([
          [Markup.button.callback('« Главное меню', 'start')],
        ]),
      }
    );
  } else {
    await ctx.answerCbQuery('⏳ Платеж еще не поступил. Подождите немного.', {
      show_alert: true,
    });
  }
});

// Мой баланс
bot.action('balance', async (ctx) => {
  await ctx.answerCbQuery();
  
  const [balance] = await db
    .select()
    .from(referralBalances)
    .where(eq(referralBalances.userId, ctx.state.user.id))
    .limit(1);

  if (!balance) {
    return ctx.reply('❌ Баланс не найден');
  }

  const message = 
    `💰 <b>Ваш баланс</b>\n\n` +
    `💵 Доступно: <b>${parseFloat(balance.balanceRub).toFixed(2)} ₽</b>\n` +
    `📈 Всего заработано: ${parseFloat(balance.totalEarned).toFixed(2)} ₽\n` +
    `🛒 Покупки рефералов: ${parseFloat(balance.totalPurchases).toFixed(2)} ₽\n` +
    `📊 Ваша комиссия: <b>${balance.commissionPercent}%</b>\n\n` +
    `💡 Чем больше покупают ваши рефералы, тем выше комиссия!\n\n` +
    `<b>Уровни комиссии:</b>\n` +
    `• 0-10,000₽ → 40%\n` +
    `• 10,000-50,000₽ → 45%\n` +
    `• 50,000-100,000₽ → 50%\n` +
    `• 100,000₽+ → 55%`;

  await ctx.editMessageText(message, {
    parse_mode: 'HTML',
    ...Markup.inlineKeyboard([
      [Markup.button.callback('💸 Вывести средства', 'withdraw')],
      [Markup.button.callback('« Главное меню', 'start')],
    ]),
  });
});

// Статистика
bot.action('stats', async (ctx) => {
  await ctx.answerCbQuery();
  
  // Количество рефералов
  const referrals = await db
    .select()
    .from(users)
    .where(eq(users.referredBy, ctx.state.user.id));

  // Заказы рефералов
  const referralIds = referrals.map((r) => r.id);
  
  let totalOrders = 0;
  if (referralIds.length > 0) {
    const referralOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.status, 'paid'));
    
    totalOrders = referralOrders.filter((o) => referralIds.includes(o.userId)).length;
  }

  const [balance] = await db
    .select()
    .from(referralBalances)
    .where(eq(referralBalances.userId, ctx.state.user.id))
    .limit(1);

  const message = 
    `📊 <b>Ваша статистика</b>\n\n` +
    `👥 Рефералов: <b>${referrals.length}</b>\n` +
    `🛒 Заказов от рефералов: <b>${totalOrders}</b>\n` +
    `💰 Заработано: <b>${parseFloat(balance?.totalEarned || '0').toFixed(2)} ₽</b>\n` +
    `📈 Комиссия: <b>${balance?.commissionPercent || 40}%</b>\n\n` +
    `💡 Приглашайте больше друзей и зарабатывайте!`;

  await ctx.editMessageText(message, {
    parse_mode: 'HTML',
    ...Markup.inlineKeyboard([
      [Markup.button.callback('🔗 Моя реф. ссылка', 'reflink')],
      [Markup.button.callback('« Главное меню', 'start')],
    ]),
  });
});

// Реферальная ссылка
bot.action('reflink', async (ctx) => {
  await ctx.answerCbQuery();
  
  const [refLink] = await db
    .select()
    .from(referralLinks)
    .where(eq(referralLinks.userId, ctx.state.user.id))
    .limit(1);

  if (!refLink) {
    return ctx.reply('❌ Ссылка не найдена');
  }

  const botUsername = process.env.TELEGRAM_BOT_USERNAME || 'bot';
  const link = `https://t.me/${botUsername}?start=ref_${refLink.code}`;

  const message = 
    `🔗 <b>Ваша реферальная ссылка:</b>\n\n` +
    `<code>${link}</code>\n\n` +
    `📊 Кликов: ${refLink.clickCount}\n\n` +
    `💰 <b>Как это работает:</b>\n` +
    `1️⃣ Поделитесь ссылкой с друзьями\n` +
    `2️⃣ Они регистрируются по вашей ссылке\n` +
    `3️⃣ Вы получаете комиссию с их покупок\n` +
    `4️⃣ Комиссия растет до 55%!\n\n` +
    `🎁 Чем больше рефералов, тем больше заработок!`;

  await ctx.editMessageText(message, {
    parse_mode: 'HTML',
    ...Markup.inlineKeyboard([
      [Markup.button.url('📤 Поделиться', `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent('Присоединяйся к магазину!')}`)],
      [Markup.button.callback('📊 Моя статистика', 'stats')],
      [Markup.button.callback('« Главное меню', 'start')],
    ]),
  });
});

// Топ рефералов
bot.action('top', async (ctx) => {
  await ctx.answerCbQuery();
  
  const topUsers = await db
    .select()
    .from(referralBalances)
    .orderBy(desc(referralBalances.totalEarned))
    .limit(10);

  if (topUsers.length === 0) {
    return ctx.reply(
      '🏆 Топ пока пуст.\n\nСтань первым!',
      Markup.inlineKeyboard([
        [Markup.button.callback('« Главное меню', 'start')],
      ])
    );
  }

  let message = '🏆 <b>Топ-10 рефералов:</b>\n\n';

  for (let i = 0; i < topUsers.length; i++) {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, topUsers[i].userId))
      .limit(1);

    const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`;
    const name = user?.firstName || 'Аноним';
    const earned = parseFloat(topUsers[i].totalEarned).toFixed(0);
    
    message += `${medal} <b>${name}</b> - ${earned}₽\n`;
  }

  message += `\n💡 Хотите попасть в топ? Приглашайте друзей!`;

  await ctx.editMessageText(message, {
    parse_mode: 'HTML',
    ...Markup.inlineKeyboard([
      [Markup.button.callback('🔗 Моя реф. ссылка', 'reflink')],
      [Markup.button.callback('« Главное меню', 'start')],
    ]),
  });
});

// Ввод купона
bot.action('coupon', async (ctx) => {
  await ctx.answerCbQuery();
  
  await ctx.editMessageText(
    `🎟️ <b>Ввод купона</b>\n\n` +
    `Отправьте код купона следующим сообщением.\n\n` +
    `Пример: SALE20`,
    {
      parse_mode: 'HTML',
      ...Markup.inlineKeyboard([
        [Markup.button.callback('« Отмена', 'start')],
      ]),
    }
  );

  userStates.set(ctx.from!.id, { action: 'waiting_coupon' });
});

// Вывод средств
bot.action('withdraw', async (ctx) => {
  await ctx.answerCbQuery();
  
  const [balance] = await db
    .select()
    .from(referralBalances)
    .where(eq(referralBalances.userId, ctx.state.user.id))
    .limit(1);

  if (!balance || parseFloat(balance.balanceRub) < 100) {
    return ctx.editMessageText(
      `💸 <b>Вывод средств</b>\n\n` +
      `❌ Минимальная сумма для вывода: <b>100 ₽</b>\n` +
      `💰 Ваш баланс: ${parseFloat(balance?.balanceRub || '0').toFixed(2)} ₽\n\n` +
      `💡 Приглашайте рефералов и зарабатывайте!`,
      {
        parse_mode: 'HTML',
        ...Markup.inlineKeyboard([
          [Markup.button.callback('🔗 Моя реф. ссылка', 'reflink')],
          [Markup.button.callback('« Главное меню', 'start')],
        ]),
      }
    );
  }

  await ctx.editMessageText(
    `💸 <b>Вывод средств</b>\n\n` +
    `💰 Доступно: <b>${parseFloat(balance.balanceRub).toFixed(2)} ₽</b>\n\n` +
    `📝 Для вывода средств отправьте:\n` +
    `<code>Адрес USDT кошелька</code>\n\n` +
    `Пример: TXYZabc123...`,
    {
      parse_mode: 'HTML',
      ...Markup.inlineKeyboard([
        [Markup.button.callback('« Отмена', 'start')],
      ]),
    }
  );

  userStates.set(ctx.from!.id, { action: 'waiting_wallet' });
});

// Помощь
bot.action('help', async (ctx) => {
  await ctx.answerCbQuery();
  
  const message = 
    `ℹ️ <b>Помощь</b>\n\n` +
    `<b>Команды:</b>\n` +
    `/start - Главное меню\n` +
    `/shop - Каталог товаров\n` +
    `/balance - Мой баланс\n` +
    `/stats - Статистика\n` +
    `/reflink - Реферальная ссылка\n\n` +
    `<b>Как купить товар:</b>\n` +
    `1️⃣ Выберите товар в магазине\n` +
    `2️⃣ Нажмите "Купить"\n` +
    `3️⃣ Оплатите через ЮMoney\n` +
    `4️⃣ Товар придет автоматически\n\n` +
    `<b>Реферальная программа:</b>\n` +
    `• Получайте до 55% с покупок рефералов\n` +
    `• Комиссия растет автоматически\n` +
    `• Вывод от 100₽ в USDT\n\n` +
    `<b>Поддержка:</b>\n` +
    `Возникли вопросы? Напишите нам!`;

  await ctx.editMessageText(message, {
    parse_mode: 'HTML',
    ...Markup.inlineKeyboard([
      [Markup.button.callback('« Главное меню', 'start')],
    ]),
  });
});

// Возврат в главное меню
bot.action('start', async (ctx) => {
  await ctx.answerCbQuery();
  await ctx.deleteMessage();
  await ctx.replyWithHTML(
    `📱 <b>Главное меню</b>\n\nВыберите действие:`,
    Markup.inlineKeyboard([
      [Markup.button.callback('🛍️ Магазин', 'shop')],
      [
        Markup.button.callback('💰 Мой баланс', 'balance'),
        Markup.button.callback('📊 Статистика', 'stats'),
      ],
      [
        Markup.button.callback('🔗 Моя реф. ссылка', 'reflink'),
        Markup.button.callback('🏆 Топ рефералов', 'top'),
      ],
      [
        Markup.button.callback('🎟️ Ввести купон', 'coupon'),
        Markup.button.callback('💸 Вывести средства', 'withdraw'),
      ],
      [Markup.button.callback('ℹ️ Помощь', 'help')],
    ])
  );
});

// Обработка текстовых сообщений (купон, кошелек)
bot.on(message('text'), async (ctx) => {
  const state = userStates.get(ctx.from.id);
  
  if (state?.action === 'waiting_coupon') {
    const code = ctx.message.text.trim().toUpperCase();
    
    const [coupon] = await db
      .select()
      .from(coupons)
      .where(eq(coupons.code, code))
      .limit(1);

    if (!coupon || !coupon.isActive) {
      return ctx.reply(
        `❌ Купон "${code}" не найден или неактивен`,
        Markup.inlineKeyboard([
          [Markup.button.callback('« Главное меню', 'start')],
        ])
      );
    }

    // Проверяем срок действия
    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
      return ctx.reply(
        `❌ Купон "${code}" истек`,
        Markup.inlineKeyboard([
          [Markup.button.callback('« Главное меню', 'start')],
        ])
      );
    }

    // Сохраняем купон в состояние
    userStates.set(ctx.from.id, { couponCode: code });

    const discountText = coupon.discountType === 'percent'
      ? `${coupon.discountPercent}%`
      : `${coupon.discountAmount}₽`;

    await ctx.reply(
      `✅ Купон "${code}" активирован!\n\n` +
      `🎁 Скидка: <b>${discountText}</b>\n\n` +
      `💡 Купон будет применен при следующей покупке`,
      {
        parse_mode: 'HTML',
        ...Markup.inlineKeyboard([
          [Markup.button.callback('🛍️ В магазин', 'shop')],
          [Markup.button.callback('« Главное меню', 'start')],
        ]),
      }
    );
  } else if (state?.action === 'waiting_wallet') {
    const wallet = ctx.message.text.trim();
    
    // Простая валидация USDT адреса (начинается с T)
    if (!wallet.startsWith('T') || wallet.length < 30) {
      return ctx.reply(
        `❌ Неверный формат кошелька\n\n` +
        `Адрес должен начинаться с "T" и содержать минимум 30 символов`,
        Markup.inlineKeyboard([
          [Markup.button.callback('« Отмена', 'start')],
        ])
      );
    }

    const [balance] = await db
      .select()
      .from(referralBalances)
      .where(eq(referralBalances.userId, ctx.state.user.id))
      .limit(1);

    const amountRub = parseFloat(balance.balanceRub);
    const usdRate = 95; // Примерный курс, лучше получать с API
    const amountUsdt = (amountRub / usdRate).toFixed(2);

    // Создаем заявку на вывод
    await db.insert(withdrawalRequests).values({
      userId: ctx.state.user.id,
      amountRub: amountRub.toString(),
      amountUsdt: amountUsdt,
      walletAddress: wallet,
      status: 'pending',
    });

    userStates.delete(ctx.from.id);

    await ctx.reply(
      `✅ <b>Заявка на вывод создана!</b>\n\n` +
      `💰 Сумма: ${amountRub.toFixed(2)} ₽ (~${amountUsdt} USDT)\n` +
      `💳 Кошелек: <code>${wallet}</code>\n\n` +
      `⏳ Заявка будет обработана в течение 24 часов`,
      {
        parse_mode: 'HTML',
        ...Markup.inlineKeyboard([
          [Markup.button.callback('« Главное меню', 'start')],
        ]),
      }
    );
  }
});

// Команды быстрого доступа
bot.command('shop', async (ctx) => {
  const activeProducts = await db
    .select()
    .from(products)
    .where(eq(products.isActive, true));

  if (activeProducts.length === 0) {
    return ctx.reply(
      '🔍 Товары пока не добавлены.',
      Markup.inlineKeyboard([[Markup.button.callback('« Главное меню', 'start')]])
    );
  }

  let message = '🛍️ <b>Наш каталог:</b>\n\n';
  const buttons = [];

  for (const product of activeProducts) {
    message += `<b>${product.name}</b>\n${product.description || ''}\n💰 ${parseFloat(product.price).toFixed(0)} ₽\n\n`;
    buttons.push([Markup.button.callback(`🛒 ${product.name}`, `product_${product.id}`)]);
  }

  buttons.push([Markup.button.callback('« Главное меню', 'start')]);
  await ctx.reply(message, { parse_mode: 'HTML', ...Markup.inlineKeyboard(buttons) });
});

bot.command('balance', async (ctx) => {
  const [balance] = await db
    .select()
    .from(referralBalances)
    .where(eq(referralBalances.userId, ctx.state.user.id))
    .limit(1);

  await ctx.reply(
    `💰 <b>Баланс:</b> ${parseFloat(balance?.balanceRub || '0').toFixed(2)} ₽\n` +
    `📈 Комиссия: ${balance?.commissionPercent || 40}%`,
    { parse_mode: 'HTML', ...Markup.inlineKeyboard([[Markup.button.callback('« Главное меню', 'start')]]) }
  );
});

bot.command('stats', async (ctx) => {
  const referrals = await db.select().from(users).where(eq(users.referredBy, ctx.state.user.id));
  await ctx.reply(
    `📊 <b>Статистика:</b>\n👥 Рефералов: ${referrals.length}`,
    { parse_mode: 'HTML', ...Markup.inlineKeyboard([[Markup.button.callback('« Главное меню', 'start')]]) }
  );
});

bot.command('reflink', async (ctx) => {
  const [refLink] = await db.select().from(referralLinks).where(eq(referralLinks.userId, ctx.state.user.id)).limit(1);
  const botUsername = process.env.TELEGRAM_BOT_USERNAME || 'bot';
  const link = `https://t.me/${botUsername}?start=ref_${refLink?.code}`;
  
  await ctx.reply(
    `🔗 <b>Ваша ссылка:</b>\n<code>${link}</code>`,
    { parse_mode: 'HTML', ...Markup.inlineKeyboard([[Markup.button.callback('« Главное меню', 'start')]]) }
  );
});

// Запуск бота
export async function startBot() {
  try {
    console.log('🤖 Starting Telegram bot...');
    await bot.launch();
    console.log('✅ Bot started successfully!');
    
    // Graceful stop
    process.once('SIGINT', () => bot.stop('SIGINT'));
    process.once('SIGTERM', () => bot.stop('SIGTERM'));
  } catch (error) {
    console.error('❌ Failed to start bot:', error);
    throw error;
  }
}

export default bot;
