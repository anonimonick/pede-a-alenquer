export type PixOrder = { id: string; customer_id: string; total: number; payment_method: string; payment_status: string; status: string };
export function pixEligibility(order: PixOrder, userId: string): string | null {
  if (order.customer_id !== userId) return 'Pedido indisponível.';
  if (order.payment_method !== 'pix') return 'Este pedido não usa Pix.';
  if (order.status === 'cancelled' || order.status === 'delivered') return 'Este pedido já foi finalizado.';
  if (order.payment_status !== 'pending') return 'O pagamento não está pendente.';
  const amount = Math.round(Number(order.total) * 100);
  if (!Number.isSafeInteger(amount) || amount < 500) return 'O Pix exige um pedido de pelo menos R$ 5,00.';
  return null;
}
export function validCpfCnpj(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  if (/^(\d)\1+$/.test(digits)) return false;
  const check = (base: string, weights: number[]) => {
    const sum = weights.reduce((n, w, i) => n + Number(base[i]) * w, 0);
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };
  if (digits.length === 11) return check(digits.slice(0,9),[10,9,8,7,6,5,4,3,2]) === Number(digits[9]) && check(digits.slice(0,10),[11,10,9,8,7,6,5,4,3,2]) === Number(digits[10]);
  if (digits.length === 14) return check(digits.slice(0,12),[5,4,3,2,9,8,7,6,5,4,3,2]) === Number(digits[12]) && check(digits.slice(0,13),[6,5,4,3,2,9,8,7,6,5,4,3,2]) === Number(digits[13]);
  return false;
}
export function paymentMatches(payment: { id: string; externalReference?: string | null | undefined; originalValue?: number | null | undefined; value: number; billingType: string }, attempt: { order_id: string; amount_cents: number; asaas_payment_id: string | null }): boolean {
  return payment.id === attempt.asaas_payment_id && payment.externalReference === attempt.order_id && payment.billingType === 'PIX' && Math.round((payment.originalValue ?? payment.value) * 100) === attempt.amount_cents;
}