import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { orders, products, coupons } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { createYooMoneyPaymentUrl, formatYooMoneyAmount } from '@/lib/yoomoney';

export interface CreatePaymentRequest {
  userId: number;
  productId: number;
  paymentMethod: 'yoomoney';
  couponCode?: string;
}

/**
 * API для создания платежа
 * POST /api/payment/create
 */
export async function POST(request: NextRequest) {
  try {
    const body: CreatePaymentRequest = await request.json();
    const { userId, productId, paymentMethod, couponCode } = body;

    // Проверяем обязательные поля
    if (!userId || !productId || !paymentMethod) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Получаем товар
    const [product] = await db
      .select()
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    if (!product.isActive) {
      return NextResponse.json(
        { error: 'Product is not available' },
        { status: 400 }
      );
    }

    let finalAmount = parseFloat(product.price);
    let discountAmount = 0;
    let appliedCouponCode: string | undefined;

    // Применяем купон, если есть
    if (couponCode) {
      const [coupon] = await db
        .select()
        .from(coupons)
        .where(eq(coupons.code, couponCode))
        .limit(1);

      if (coupon && coupon.isActive) {
        // Проверяем срок действия
        if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
          return NextResponse.json(
            { error: 'Coupon has expired' },
            { status: 400 }
          );
        }

        // Проверяем лимит использований
        if (coupon.limitType === 'activations' && coupon.usageLimit) {
          if (coupon.usageCount >= coupon.usageLimit) {
            return NextResponse.json(
              { error: 'Coupon usage limit reached' },
              { status: 400 }
            );
          }
        }

        // Вычисляем скидку
        if (coupon.discountType === 'percent' && coupon.discountPercent) {
          discountAmount = (finalAmount * coupon.discountPercent) / 100;
          
          // Применяем максимальную скидку, если указана
          if (coupon.maxDiscountAmount) {
            const maxDiscount = parseFloat(coupon.maxDiscountAmount);
            discountAmount = Math.min(discountAmount, maxDiscount);
          }
        } else if (coupon.discountType === 'fixed' && coupon.discountAmount) {
          discountAmount = parseFloat(coupon.discountAmount);
        }

        finalAmount -= discountAmount;
        appliedCouponCode = coupon.code;

        // Увеличиваем счетчик использований
        await db
          .update(coupons)
          .set({ usageCount: coupon.usageCount + 1 })
          .where(eq(coupons.id, coupon.id));
      }
    }

    // Создаем заказ
    const [order] = await db
      .insert(orders)
      .values({
        userId,
        productId,
        amount: finalAmount.toString(),
        paymentMethod,
        status: 'pending',
        couponCode: appliedCouponCode,
        discountAmount: discountAmount.toString(),
      })
      .returning();

    // Генерируем URL для оплаты в зависимости от метода
    let paymentUrl: string;

    if (paymentMethod === 'yoomoney') {
      const receiver = process.env.YOOMONEY_WALLET;
      if (!receiver) {
        return NextResponse.json(
          { error: 'Payment method not configured' },
          { status: 500 }
        );
      }

      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
      
      paymentUrl = createYooMoneyPaymentUrl({
        receiver,
        quickpay_form: 'shop',
        targets: `Оплата заказа #${order.id} - ${product.name}`,
        paymentType: 'PC', // ЮMoney кошелек
        sum: formatYooMoneyAmount(finalAmount),
        label: order.id.toString(),
        successURL: `${baseUrl}/payment/success?orderId=${order.id}`,
      });
    } else {
      return NextResponse.json(
        { error: 'Unsupported payment method' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      orderId: order.id,
      amount: finalAmount,
      discountAmount,
      paymentUrl,
    });
  } catch (error) {
    console.error('Create payment error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
