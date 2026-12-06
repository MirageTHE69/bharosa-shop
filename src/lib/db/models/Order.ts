import mongoose, { Schema, models, model } from 'mongoose';

export const PAYMENT_METHODS = ['razorpay', 'cod'] as const;
export const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded'] as const;
export const ORDER_STATUSES = ['placed', 'confirmed', 'shipped', 'delivered', 'cancelled'] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface OrderItem {
  product_id: mongoose.Types.ObjectId;
  vendor_id: mongoose.Types.ObjectId;
  slug: string;
  title: string;
  weight: string | null;
  image_url: string | null;
  batch_code: string | null;
  vendor_name: string;
  price: number;
  quantity: number;
}

export interface OrderDoc extends mongoose.Document {
  order_number: string;
  user_id: mongoose.Types.ObjectId;
  contact: { name: string; phone: string; email: string };
  address: { line1: string; line2: string | null; landmark: string | null; city: string; state: string; pincode: string };
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  status: OrderStatus;
  razorpay: { order_id: string | null; payment_id: string | null; signature: string | null };
  paid_at: Date | null;
  cancelled_reason: string | null;
  status_history: { status: string; at: Date; note: string | null }[];
  createdAt: Date;
  updatedAt: Date;
}

const orderItemSchema = new Schema<OrderItem>(
  {
    product_id: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    vendor_id: { type: Schema.Types.ObjectId, ref: 'Vendor', required: true },
    slug: { type: String, required: true },
    title: { type: String, required: true },
    weight: { type: String, default: null },
    image_url: { type: String, default: null },
    batch_code: { type: String, default: null },
    vendor_name: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const orderSchema = new Schema<OrderDoc>(
  {
    order_number: { type: String, required: true, unique: true },
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    contact: {
      name: { type: String, required: true },
      phone: { type: String, required: true },
      email: { type: String, required: true },
    },
    address: {
      line1: { type: String, required: true },
      line2: { type: String, default: null },
      landmark: { type: String, default: null },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
    },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, required: true },
    shipping: { type: Number, required: true },
    total: { type: Number, required: true },
    payment_method: { type: String, enum: PAYMENT_METHODS, required: true },
    payment_status: { type: String, enum: PAYMENT_STATUSES, default: 'pending', index: true },
    status: { type: String, enum: ORDER_STATUSES, default: 'placed', index: true },
    razorpay: {
      order_id: { type: String, default: null, index: true },
      payment_id: { type: String, default: null },
      signature: { type: String, default: null },
    },
    paid_at: { type: Date, default: null },
    cancelled_reason: { type: String, default: null },
    status_history: {
      type: [{ status: String, at: Date, note: { type: String, default: null } }],
      default: [],
    },
  },
  { timestamps: true }
);

orderSchema.index({ 'items.vendor_id': 1, createdAt: -1 });

export const Order = models.Order || model<OrderDoc>('Order', orderSchema);
