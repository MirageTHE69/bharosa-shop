// Shipping rule shared by the cart drawer (display) and the server (charging).
export const FREE_SHIPPING_THRESHOLD = 999;
export const SHIPPING_FEE = 79;
export const MAX_QTY_PER_ITEM = 20;

export function shippingFor(subtotal: number): number {
  return subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
}

// Delivery is charged unless every item ships free; the free-delivery threshold
// applies to the whole basket.
export function shippingForItems(items: { price: number; quantity: number; freeShipping?: boolean }[]): number {
  if (items.length === 0 || items.every((i) => i.freeShipping)) return 0;
  return shippingFor(items.reduce((s, i) => s + i.price * i.quantity, 0));
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}
