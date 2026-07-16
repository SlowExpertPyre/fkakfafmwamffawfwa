import { pgTable, serial, varchar, text, timestamp, integer, boolean, decimal, jsonb } from 'drizzle-orm/pg-core';

// Пользователи
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  telegramId: varchar('telegram_id', { length: 255 }).unique().notNull(),
  username: varchar('username', { length: 255 }),
  firstName: varchar('first_name', { length: 255 }),
  lastName: varchar('last_name', { length: 255 }),
  referredBy: integer('referred_by'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Товары
export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  price: decimal('price', { precision: 10, scale: 2 }).notNull(),
  productType: varchar('product_type', { length: 50 }).notNull(), // 'invite_link', 'digital'
  channelId: varchar('channel_id', { length: 255 }),
  digitalContent: text('digital_content'),
  photoFileId: varchar('photo_file_id', { length: 255 }),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Заказы
export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  productId: integer('product_id').references(() => products.id).notNull(),
  amount: decimal('amount', { precision: 10, scale: 2 }).notNull(),
  paymentMethod: varchar('payment_method', { length: 50 }).notNull(), // 'yoomoney', 'cryptobot', 'stripe', etc.
  status: varchar('status', { length: 50 }).default('pending').notNull(), // 'pending', 'paid', 'delivered', 'failed'
  paymentData: jsonb('payment_data'), // Данные платежа
  couponCode: varchar('coupon_code', { length: 50 }),
  discountAmount: decimal('discount_amount', { precision: 10, scale: 2 }).default('0'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  paidAt: timestamp('paid_at'),
});

// Купоны
export const coupons = pgTable('coupons', {
  id: serial('id').primaryKey(),
  code: varchar('code', { length: 50 }).unique().notNull(),
  discountType: varchar('discount_type', { length: 20 }).notNull(), // 'percent', 'fixed'
  discountPercent: integer('discount_percent'),
  discountAmount: decimal('discount_amount', { precision: 10, scale: 2 }),
  limitType: varchar('limit_type', { length: 20 }), // 'activations', 'amount'
  usageLimit: integer('usage_limit'),
  usageCount: integer('usage_count').default(0).notNull(),
  maxDiscountAmount: decimal('max_discount_amount', { precision: 10, scale: 2 }),
  isActive: boolean('is_active').default(true).notNull(),
  expiresAt: timestamp('expires_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Реферальные ссылки
export const referralLinks = pgTable('referral_links', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  code: varchar('code', { length: 50 }).unique().notNull(),
  clickCount: integer('click_count').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Балансы рефералов
export const referralBalances = pgTable('referral_balances', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).unique().notNull(),
  balanceRub: decimal('balance_rub', { precision: 10, scale: 2 }).default('0').notNull(),
  totalEarned: decimal('total_earned', { precision: 10, scale: 2 }).default('0').notNull(),
  totalPurchases: decimal('total_purchases', { precision: 10, scale: 2 }).default('0').notNull(),
  commissionPercent: integer('commission_percent').default(40).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Покупки (для реферальной системы)
export const purchases = pgTable('purchases', {
  id: serial('id').primaryKey(),
  buyerId: integer('buyer_id').references(() => users.id).notNull(),
  referrerId: integer('referrer_id').references(() => users.id),
  orderId: integer('order_id').references(() => orders.id).notNull(),
  amount: decimal('amount', { precision: 10, scale: 2 }).notNull(),
  commissionAmount: decimal('commission_amount', { precision: 10, scale: 2 }).default('0').notNull(),
  commissionPercent: integer('commission_percent').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Заявки на вывод средств
export const withdrawalRequests = pgTable('withdrawal_requests', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  amountRub: decimal('amount_rub', { precision: 10, scale: 2 }).notNull(),
  amountUsdt: decimal('amount_usdt', { precision: 10, scale: 2 }).notNull(),
  walletAddress: varchar('wallet_address', { length: 255 }).notNull(),
  status: varchar('status', { length: 50 }).default('pending').notNull(), // 'pending', 'approved', 'rejected'
  processedBy: integer('processed_by').references(() => users.id),
  processedAt: timestamp('processed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Тикеты поддержки
export const supportTickets = pgTable('support_tickets', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  category: varchar('category', { length: 50 }).notNull(), // 'support', 'payment', 'refund', 'technical'
  subject: varchar('subject', { length: 255 }).notNull(),
  status: varchar('status', { length: 50 }).default('open').notNull(), // 'open', 'claimed', 'closed'
  claimedBy: integer('claimed_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  closedAt: timestamp('closed_at'),
});

// Сообщения в тикетах
export const supportMessages = pgTable('support_messages', {
  id: serial('id').primaryKey(),
  ticketId: integer('ticket_id').references(() => supportTickets.id).notNull(),
  userId: integer('user_id').references(() => users.id).notNull(),
  message: text('message').notNull(),
  isAdmin: boolean('is_admin').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Администраторы
export const admins = pgTable('admins', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).unique().notNull(),
  permissions: jsonb('permissions'), // Разрешения админа
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Логи действий
export const botLogs = pgTable('bot_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  action: varchar('action', { length: 100 }).notNull(),
  details: jsonb('details'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
