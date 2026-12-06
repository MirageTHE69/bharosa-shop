import crypto from 'crypto';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db/connect';
import { Order, type OrderDoc, type OrderStatus, type PaymentMethod, type PaymentStatus } from '@/lib/db/models/Order';
import { Product } from '@/lib/db/models/Product';
import { Vendor } from '@/lib/db/models/Vendor';
import { MAX_QTY_PER_ITEM, shippingForItems } from '@/lib/pricing';

// ---------- Serialized shape used by pages ----------

export interface OrderView {
  id: string;
  orderNumber: string;
  userId: string;
  contact: { name: string; phone: string; email: string };
  address: { line1: string; line2: string | null; landmark: string | null; city: string; state: string; pincode: string };
  items: {
    productId: string;
    slug: string;
    title: string;
    weight: string | null;
    imageUrl: string | null;
    batchCode: string | null;
    vendorName: string;
    price: number;
    quantity: number;
  }[];
  subtotal: number;
  shipping: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  paidAt: string | null;
  cancelledReason: string | null;
  history: { status: string; at: string; note: string | null }[];
  createdAt: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toView(doc: any): OrderView {
  return {
    id: doc._id.toString(),
    orderNumber: doc.order_number,
    userId: doc.user_id.toString(),
    contact: doc.contact,
    address: doc.address,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    items: doc.items.map((i: any) => ({
      productId: i.product_id.toString(),
      slug: i.slug,
      title: i.title,
      weight: i.weight,
      imageUrl: i.image_url,
      batchCode: i.batch_code,
      vendorName: i.vendor_name,
      price: i.price,
      quantity: i.quantity,
    })),
    subtotal: doc.subtotal,
    shipping: doc.shipping,
    total: doc.total,
    paymentMethod: doc.payment_method,
    paymentStatus: doc.payment_status,
    status: doc.status,
    razorpayOrderId: doc.razorpay?.order_id ?? null,
    razorpayPaymentId: doc.razorpay?.payment_id ?? null,
    paidAt: doc.paid_at ? new Date(doc.paid_at).toISOString() : null,
    cancelledReason: doc.cancelled_reason ?? null,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    history: (doc.status_history ?? []).map((h: any) => ({ status: h.status, at: new Date(h.at).toISOString(), note: h.note ?? null })),
    createdAt: new Date(doc.createdAt).toISOString(),
  };
}

// ---------- Creating orders ----------

export class CheckoutError extends Error {}

export interface CheckoutInput {
  userId: string;
  contact: { name: string; phone: string; email: string };
  address: { line1: string; line2?: string; landmark?: string; city: string; state: string; pincode: string };
  items: { productId: string; quantity: number }[];
  paymentMethod: PaymentMethod;
}

function newOrderNumber(): string {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `BH${ymd}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

// Prices always come from the database, never from the browser.
async function priceItems(items: CheckoutInput['items']) {
  const wanted = new Map<string, number>();
  for (const { productId, quantity } of items) {
    if (!mongoose.isValidObjectId(productId)) throw new CheckoutError('Your basket contains an invalid item.');
    const q = Math.floor(Number(quantity));
    if (!Number.isFinite(q) || q < 1) continue;
    wanted.set(productId, Math.min(MAX_QTY_PER_ITEM, (wanted.get(productId) ?? 0) + q));
  }
  if (wanted.size === 0) throw new CheckoutError('Your basket is empty.');

  const docs = await Product.find({ _id: { $in: [...wanted.keys()] }, status: 'approved' })
    // Pass the model explicitly: in a serverless function Vendor may not be registered yet.
    .populate({ path: 'vendor_id', select: 'name status', model: Vendor })
    .lean();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const available = (docs as any[]).filter((d) => d.vendor_id?.status === 'verified');
  if (available.length !== wanted.size) {
    throw new CheckoutError('Some items in your basket are no longer available. Please review your basket.');
  }

  const lines = available.map((d) => ({
    product_id: d._id,
    vendor_id: d.vendor_id._id,
    slug: d.slug,
    title: d.title,
    weight: d.weight ?? null,
    image_url: d.image_url ?? null,
    batch_code: d.batch_code ?? null,
    vendor_name: d.vendor_id.name,
    price: d.price,
    quantity: wanted.get(d._id.toString())!,
  }));
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const shipping = shippingForItems(
    available.map((d) => ({ price: d.price, quantity: wanted.get(d._id.toString())!, freeShipping: Boolean(d.free_shipping) }))
  );
  return { lines, subtotal, shipping, total: subtotal + shipping };
}

export async function createOrder(input: CheckoutInput): Promise<OrderView> {
  await connectDB();
  const { lines, subtotal, shipping, total } = await priceItems(input.items);
  const doc = await Order.create({
    order_number: newOrderNumber(),
    user_id: input.userId,
    contact: input.contact,
    address: {
      line1: input.address.line1,
      line2: input.address.line2 || null,
      landmark: input.address.landmark || null,
      city: input.address.city,
      state: input.address.state,
      pincode: input.address.pincode,
    },
    items: lines,
    subtotal,
    shipping,
    total,
    payment_method: input.paymentMethod,
    payment_status: 'pending',
    status: 'placed',
    status_history: [{ status: 'placed', at: new Date(), note: input.paymentMethod === 'cod' ? 'Cash on delivery' : 'Awaiting online payment' }],
  });
  return toView(doc.toObject());
}

// ---------- Reading ----------

export async function getOrderByNumber(orderNumber: string): Promise<OrderView | null> {
  await connectDB();
  const doc = await Order.findOne({ order_number: orderNumber }).lean();
  return doc ? toView(doc) : null;
}

export async function getOrderById(id: string): Promise<OrderView | null> {
  if (!mongoose.isValidObjectId(id)) return null;
  await connectDB();
  const doc = await Order.findById(id).lean();
  return doc ? toView(doc) : null;
}

export async function listOrdersForUser(userId: string): Promise<OrderView[]> {
  await connectDB();
  const docs = await Order.find({ user_id: userId }).sort({ createdAt: -1 }).limit(100).lean();
  return docs.map(toView);
}

export async function listOrdersForAdmin(filter: { status?: string; payment?: string } = {}): Promise<OrderView[]> {
  await connectDB();
  const q: Record<string, string> = {};
  if (filter.status) q.status = filter.status;
  if (filter.payment) q.payment_status = filter.payment;
  const docs = await Order.find(q).sort({ createdAt: -1 }).limit(300).lean();
  return docs.map(toView);
}

// ---------- Payment state changes (idempotent) ----------

export async function attachRazorpayOrder(orderNumber: string, razorpayOrderId: string) {
  await connectDB();
  await Order.updateOne({ order_number: orderNumber }, { $set: { 'razorpay.order_id': razorpayOrderId } });
}

export async function markOrderPaid(
  match: { orderNumber?: string; razorpayOrderId?: string },
  payment: { paymentId: string; signature?: string | null; note: string }
): Promise<OrderDoc | null> {
  await connectDB();
  const filter = match.orderNumber ? { order_number: match.orderNumber } : { 'razorpay.order_id': match.razorpayOrderId };
  return Order.findOneAndUpdate(
    { ...filter, payment_status: { $ne: 'paid' } },
    {
      $set: {
        payment_status: 'paid',
        paid_at: new Date(),
        'razorpay.payment_id': payment.paymentId,
        ...(payment.signature ? { 'razorpay.signature': payment.signature } : {}),
      },
      $push: { status_history: { status: 'payment received', at: new Date(), note: payment.note } },
    },
    { new: true }
  );
}

export async function markPaymentStatus(razorpayOrderId: string, status: 'failed' | 'refunded', note: string) {
  await connectDB();
  const guard = status === 'failed' ? { payment_status: 'pending' } : { payment_status: 'paid' };
  await Order.updateOne(
    { 'razorpay.order_id': razorpayOrderId, ...guard },
    { $set: { payment_status: status }, $push: { status_history: { status: `payment ${status}`, at: new Date(), note } } }
  );
}

export async function updateOrderStatus(id: string, status: OrderStatus, note: string | null) {
  await connectDB();
  await Order.updateOne(
    { _id: id },
    {
      $set: { status, ...(status === 'cancelled' ? { cancelled_reason: note } : {}) },
      $push: { status_history: { status, at: new Date(), note } },
    }
  );
}

export async function markCodPaid(id: string) {
  await connectDB();
  await Order.updateOne(
    { _id: id, payment_method: 'cod', payment_status: 'pending' },
    {
      $set: { payment_status: 'paid', paid_at: new Date() },
      $push: { status_history: { status: 'payment received', at: new Date(), note: 'Cash collected on delivery' } },
    }
  );
}

// ---------- Farmer (vendor) view ----------

export interface VendorOrderView extends OrderView {
  vendorSubtotal: number;
}

// A farmer only sees orders that are real: Cash on Delivery, or online and paid
// (refunded kept for their records). Only their own items are included.
const VENDOR_VISIBLE = { $or: [{ payment_method: 'cod' }, { payment_status: { $in: ['paid', 'refunded'] } }] };

function forVendor(view: OrderView, ownProductIds: Set<string>): VendorOrderView {
  const items = view.items.filter((i) => ownProductIds.has(i.productId));
  return { ...view, items, vendorSubtotal: items.reduce((s, i) => s + i.price * i.quantity, 0) };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function vendorItemIds(doc: any, vendorId: string): Set<string> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return new Set(doc.items.filter((i: any) => i.vendor_id.toString() === vendorId).map((i: any) => i.product_id.toString()));
}

export async function listOrdersForVendor(vendorId: string): Promise<VendorOrderView[]> {
  if (!mongoose.isValidObjectId(vendorId)) return [];
  await connectDB();
  const docs = await Order.find({ 'items.vendor_id': vendorId, ...VENDOR_VISIBLE }).sort({ createdAt: -1 }).limit(200).lean();
  return docs.map((d) => forVendor(toView(d), vendorItemIds(d, vendorId)));
}

export async function getOrderForVendor(orderNumber: string, vendorId: string): Promise<VendorOrderView | null> {
  if (!mongoose.isValidObjectId(vendorId)) return null;
  await connectDB();
  const doc = await Order.findOne({ order_number: orderNumber, 'items.vendor_id': vendorId, ...VENDOR_VISIBLE }).lean();
  return doc ? forVendor(toView(doc), vendorItemIds(doc, vendorId)) : null;
}

// ---------- Admin dashboard numbers ----------

export async function getOrderStats() {
  await connectDB();
  const [toFulfil, awaitingPayment, total, revenue] = await Promise.all([
    Order.countDocuments({ status: 'placed', $or: [{ payment_method: 'cod' }, { payment_status: 'paid' }] }),
    Order.countDocuments({ payment_method: 'razorpay', payment_status: 'pending', status: { $ne: 'cancelled' } }),
    Order.countDocuments({}),
    Order.aggregate([{ $match: { payment_status: 'paid' } }, { $group: { _id: null, sum: { $sum: '$total' } } }]),
  ]);
  return { toFulfil, awaitingPayment, total, paidRevenue: revenue[0]?.sum ?? 0 };
}
