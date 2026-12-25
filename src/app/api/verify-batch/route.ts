import { NextResponse } from 'next/server';
import { getApprovedProductByBatchCode } from '@/lib/data/products';

export const dynamic = 'force-dynamic';

// Batch Verifier: look up any approved product by the batch code on its pack.
export async function GET(request: Request) {
  const code = (new URL(request.url).searchParams.get('code') ?? '').trim();
  if (!code) return NextResponse.json({ error: 'missing' }, { status: 400 });
  try {
    const product = await getApprovedProductByBatchCode(code);
    if (!product) return NextResponse.json({ error: 'not_found' }, { status: 404 });
    return NextResponse.json({ product }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('Batch lookup failed:', err);
    return NextResponse.json({ error: 'unavailable' }, { status: 503 });
  }
}
