import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { orders, referralBalances, purchases, users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { verifyYooMoneyNotification, type YooMoneyNotification } from '@/lib/yoomoney';

/**
 * Webhook для обработки уведомлений от YooMoney
 * POST /api/payment/yoomoney
 */
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    
    // Преобразуем FormData в объект
    const notification: YooMoneyNotification = {
      notification_type: formData.get('notification_type') as string,
      operation_id: formData.get('operation_id') as string,
      amount: formData.get('amount') as string,
      currency: formData.get('currency') as string,
      datetime: formData.get('datetime') as string,
      sender: formData.get('sender') as string,
      codepro: formData.get('codepro') as string,
      label: formData.get('label') as string,
      sha1_hash: formData.get('sha1_hash') as string,
      test_notification: formData.get('test_notification') as string || undefined,
      withdraw_amount: formData.get('withdraw_amount') as string || undefined,
    };

    // Проверяем наличие обязательных полей
    if (!notification.operation_id || !notification.label) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Проверяем подпись
    const secret = process.env.YOOMONEY_NOTIFICATION_SECRET;
    if (!secret) {
      console.error('YOOMONEY_NOTIFICATION_SECRET not configured');
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      );
    }

    const isValid = verifyYooMoneyNotification(notification, secret);
    if (!isValid) {
      console.error('Invalid YooMoney signature');
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 400 }
      );
    }

    // Извлекаем order ID из label
    const orderId = parseInt(notification.label, 10);
    if (isNaN(orderId)) {
      return NextResponse.json(
        { error: 'Invalid order ID' },
        { status: 400 }
      );
    }

    // Находим заказ
    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (!order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      );
    }

    // Проверяем, не был ли заказ уже оплачен
    if (order.status === 'paid' || order.status === 'delivered') {
      return NextResponse.json({ success: true, message: 'Already processed' });
    }

    // Проверяем сумму
    const paidAmount = parseFloat(notification.amount);
    const expectedAmount = parseFloat(order.amount);
    
    if (Math.abs(paidAmount - expectedAmount) > 0.01) {
      console.error(`Amount mismatch: expected ${expectedAmount}, got ${paidAmount}`);
      return NextResponse.json(
        { error: 'Amount mismatch' },
        { status: 400 }
      );
    }

    // Обновляем статус заказа
    await db
      .update(orders)
      .set({
        status: 'paid',
        paidAt: new Date(),
        paymentData: notification as any,
      })
      .where(eq(orders.id, orderId));

    // Обрабатываем реферальную комиссию
    await processReferralCommission(order.userId, paidAmount, orderId);

    console.log(`YooMoney payment processed: Order #${orderId}, Amount: ${paidAmount}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('YooMoney webhook error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * Обрабатывает реферальную комиссию
 */
async function processReferralCommission(userId: number, amount: number, orderId: number) {
  try {
    // Получаем пользователя
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user || !user.referredBy) {
      // Нет реферера - записываем покупку без комиссии
      await db.insert(purchases).values({
        buyerId: userId,
        referrerId: null,
        orderId: orderId,
        amount: amount.toString(),
        commissionAmount: '0',
        commissionPercent: 0,
      });
      return;
    }

    // Получаем баланс реферера
    const [referrerBalance] = await db
      .select()
      .from(referralBalances)
      .where(eq(referralBalances.userId, user.referredBy))
      .limit(1);

    if (!referrerBalance) {
      return;
    }

    // Вычисляем комиссию
    const commissionPercent = referrerBalance.commissionPercent || 40;
    const commissionAmount = (amount * commissionPercent) / 100;

    // Обновляем баланс реферера
    const newBalance = parseFloat(referrerBalance.balanceRub) + commissionAmount;
    const newTotalEarned = parseFloat(referrerBalance.totalEarned) + commissionAmount;
    const newTotalPurchases = parseFloat(referrerBalance.totalPurchases) + amount;

    // Определяем новый процент комиссии на основе объема покупок
    let newCommissionPercent = 40;
    if (newTotalPurchases >= 100000) {
      newCommissionPercent = 55;
    } else if (newTotalPurchases >= 50000) {
      newCommissionPercent = 50;
    } else if (newTotalPurchases >= 10000) {
      newCommissionPercent = 45;
    }

    await db
      .update(referralBalances)
      .set({
        balanceRub: newBalance.toString(),
        totalEarned: newTotalEarned.toString(),
        totalPurchases: newTotalPurchases.toString(),
        commissionPercent: newCommissionPercent,
        updatedAt: new Date(),
      })
      .where(eq(referralBalances.userId, user.referredBy));

    // Записываем покупку
    await db.insert(purchases).values({
      buyerId: userId,
      referrerId: user.referredBy,
      orderId: orderId,
      amount: amount.toString(),
      commissionAmount: commissionAmount.toString(),
      commissionPercent: commissionPercent,
    });
  } catch (error) {
    console.error('Error processing referral commission:', error);
  }
}
