import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db/connect';
import { NewsletterSubscriber } from '@/lib/db/models/NewsletterSubscriber';

export const dynamic = 'force-dynamic';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Footer "Join" form. Idempotent: subscribing twice is not an error.
export async function POST(request: Request) {
  let email = '';
  try {
    const body = await request.json();
    email = String(body?.email ?? '').trim().toLowerCase().slice(0, 120);
  } catch {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  }
  if (!EMAIL.test(email)) return NextResponse.json({ error: 'invalid' }, { status: 400 });

  try {
    await connectDB();
    const result = await NewsletterSubscriber.updateOne({ email }, { $setOnInsert: { email, source: 'footer' } }, { upsert: true });
    return NextResponse.json({ ok: true, alreadySubscribed: result.upsertedCount === 0 });
  } catch (err) {
    console.error('Newsletter subscribe failed:', err);
    return NextResponse.json({ error: 'unavailable' }, { status: 503 });
  }
}
