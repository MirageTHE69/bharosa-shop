'use server';

import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { ORDER_STATUSES, type OrderStatus } from '@/lib/db/models/Order';
import { getOrderById, markCodPaid, updateOrderStatus } from '@/lib/orders';
import type { ActionResult } from '@/lib/actions/auth';

async function requireAdmin() {
  const session = await auth();
  return session?.user?.role === 'admin';
}

export async function adminSetOrderStatus(orderId: string, status: string, note: string): Promise<ActionResult> {
  if (!(await requireAdmin())) return { error: 'Admin access required.' };
  if (!ORDER_STATUSES.includes(status as OrderStatus)) return { error: 'Unknown status.' };
  const trimmed = note.trim().slice(0, 300);
  if (status === 'cancelled' && !trimmed) return { error: 'Please give a reason for cancelling.' };

  try {
    // Online orders can only move forward once Razorpay has confirmed payment.
    const order = await getOrderById(orderId);
    if (!order) return { error: 'Order not found.' };
    if (order.paymentMethod === 'razorpay' && order.paymentStatus !== 'paid' && status !== 'cancelled') {
      return { error: 'This online order has not been paid. It can only be confirmed, shipped or delivered after the payment is received.' };
    }
    await updateOrderStatus(orderId, status as OrderStatus, trimmed || null);
  } catch (err) {
    console.error('Order status update failed:', err);
    return { error: 'Could not update the order. Please try again.' };
  }
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath('/admin/orders');
  return {};
}

export async function adminMarkCodPaid(orderId: string): Promise<ActionResult> {
  if (!(await requireAdmin())) return { error: 'Admin access required.' };
  try {
    await markCodPaid(orderId);
  } catch (err) {
    console.error('Marking COD paid failed:', err);
    return { error: 'Could not update the payment. Please try again.' };
  }
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath('/admin/orders');
  return {};
}
