import crypto from 'crypto';

// Типы для YooMoney
export interface YooMoneyPaymentParams {
  receiver: string; // Номер кошелька YooMoney
  quickpay_form: 'shop' | 'donate' | 'button';
  targets: string; // Назначение платежа
  paymentType: 'PC' | 'AC' | 'MC'; // PC - ЮMoney, AC - карты, MC - мобильный
  sum: number;
  label?: string; // Уникальный идентификатор платежа
  successURL?: string;
}

export interface YooMoneyNotification {
  notification_type: string;
  operation_id: string;
  amount: string;
  currency: string;
  datetime: string;
  sender: string;
  codepro: string;
  label: string;
  sha1_hash: string;
  test_notification?: string;
  withdraw_amount?: string;
}

/**
 * Создает URL для оплаты через YooMoney
 * @param params Параметры платежа
 * @returns URL для редиректа пользователя
 */
export function createYooMoneyPaymentUrl(params: YooMoneyPaymentParams): string {
  const baseUrl = 'https://yoomoney.ru/quickpay/confirm.xml';
  
  const urlParams = new URLSearchParams({
    receiver: params.receiver,
    quickpay_form: params.quickpay_form,
    targets: params.targets,
    paymentType: params.paymentType,
    sum: params.sum.toString(),
  });

  if (params.label) {
    urlParams.append('label', params.label);
  }

  if (params.successURL) {
    urlParams.append('successURL', params.successURL);
  }

  return `${baseUrl}?${urlParams.toString()}`;
}

/**
 * Проверяет подпись уведомления от YooMoney
 * @param notification Данные уведомления
 * @param secret Секретный ключ (notification_secret)
 * @returns true если подпись валидна
 */
export function verifyYooMoneyNotification(
  notification: YooMoneyNotification,
  secret: string
): boolean {
  const {
    notification_type,
    operation_id,
    amount,
    currency,
    datetime,
    sender,
    codepro,
    label,
    sha1_hash,
  } = notification;

  // Формируем строку для проверки подписи
  const str = [
    notification_type,
    operation_id,
    amount,
    currency,
    datetime,
    sender,
    codepro,
    secret,
    label,
  ].join('&');

  // Вычисляем SHA-1 хеш
  const hash = crypto.createHash('sha1').update(str).digest('hex');

  return hash === sha1_hash;
}

/**
 * Получает статус платежа через API YooMoney
 * Требует OAuth токен
 */
export async function getYooMoneyOperationDetails(
  operationId: string,
  accessToken: string
) {
  const response = await fetch('https://yoomoney.ru/api/operation-details', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Authorization': `Bearer ${accessToken}`,
    },
    body: new URLSearchParams({
      operation_id: operationId,
    }),
  });

  if (!response.ok) {
    throw new Error(`YooMoney API error: ${response.statusText}`);
  }

  return await response.json();
}

/**
 * Форматирует сумму для YooMoney (2 знака после запятой)
 */
export function formatYooMoneyAmount(amount: number): number {
  return Math.round(amount * 100) / 100;
}
