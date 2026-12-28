import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const parsedMin = Number(process.env.SUPPORTER_MIN_AMOUNT);
const MIN_AMOUNT = Number.isFinite(parsedMin) && parsedMin > 0 ? parsedMin : 5000;

function getHeaderValue(req: VercelRequest, name: string): string {
  const val = req.headers[name.toLowerCase()];
  return Array.isArray(val) ? val[0] ?? '' : val ?? '';
}

function safeTokenEquals(a: string, b: string): boolean {
  if (!a || !b) return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function parseBody(body: unknown): Record<string, unknown> {
  if (typeof body === 'string') {
    try {
      const parsed = JSON.parse(body);
      return typeof parsed === 'object' && parsed !== null ? parsed : {};
    } catch {
      return {};
    }
  }
  return typeof body === 'object' && body !== null
    ? (body as Record<string, unknown>)
    : {};
}

function extractEmail(payload: Record<string, unknown>): string | null {
  const candidates = [
    payload.supporter_email,
    payload.email,
    payload.supporter_message,
    payload.message,
  ];
  for (const item of candidates) {
    if (typeof item !== 'string') continue;
    const match = item.match(EMAIL_REGEX);
    if (match) return match[0].trim().toLowerCase();
  }
  return null;
}

function extractGrossAmount(payload: Record<string, unknown>): number {
  // Akan dicocokkan ulang dengan raw_payload hasil Send Webhook Test di Trakteer
  const direct = payload.price ?? payload.amount ?? payload.gross_amount;
  if (direct !== undefined && direct !== null) {
    const num = Number(direct);
    if (Number.isFinite(num) && num > 0) return Math.round(num);
  }
  const qty = Number(payload.quantity ?? 0);
  const unitPrice = Number(payload.unit_price ?? 0);
  if (Number.isFinite(qty) && Number.isFinite(unitPrice) && qty > 0 && unitPrice > 0) {
    return Math.round(qty * unitPrice);
  }
  return 0;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const expectedToken = process.env.TRAKTEER_WEBHOOK_TOKEN ?? '';
  // Nama header token akan diverifikasi ulang lewat dokumentasi / Send Webhook Test Trakteer
  const incomingToken =
    getHeaderValue(req, 'x-webhook-token') ||
    getHeaderValue(req, 'x-trakteer-token');

  if (!expectedToken || !safeTokenEquals(incomingToken, expectedToken)) {
    return res.status(401).json({ ok: false, error: 'Unauthorized webhook' });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    return res.status(500).json({ ok: false, error: 'Missing Supabase server env' });
  }

  const payload = parseBody(req.body);
  const txId = String(
    payload.transaction_id ?? payload.order_id ?? payload.id ?? ''
  ).trim();

  if (!txId) {
    return res.status(200).json({
      ok: true,
      ignored: true,
      reason: 'Missing transaction_id',
    });
  }

  const amount = extractGrossAmount(payload);
  const email = extractEmail(payload);

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Cek idempotency (anti proses ganda saat Trakteer retry)
  const { error: logError } = await supabase
    .from('trakteer_webhook_events')
    .insert({
      transaction_id: txId,
      email,
      amount,
      raw_payload: payload,
    });

  if (logError) {
    if (logError.code === '23505') {
      return res.status(200).json({ ok: true, duplicate: true });
    }
    return res.status(500).json({ ok: false, error: 'Failed to log event' });
  }

  if (!email) {
    return res.status(200).json({
      ok: true,
      activated: false,
      reason: 'No email found in message (cek manual jika supporter DM)',
    });
  }

  // 2. Akumulasi total nominal per email
  const { data: existing, error: existingError } = await supabase
    .from('supporters')
    .select('total_amount, is_supporter')
    .eq('email', email)
    .maybeSingle();

  if (existingError) {
    return res.status(500).json({ ok: false, error: 'Failed to read supporter' });
  }

  const newTotal = (existing?.total_amount ?? 0) + amount;
  const shouldActivate = Boolean(existing?.is_supporter) || newTotal >= MIN_AMOUNT;

  const { error: upsertError } = await supabase.from('supporters').upsert(
    {
      email,
      is_supporter: shouldActivate,
      total_amount: newTotal,
      last_transaction_id: txId,
      source: 'trakteer',
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'email' }
  );

  if (upsertError) {
    return res.status(500).json({ ok: false, error: 'Failed to upsert supporter' });
  }

  return res.status(200).json({
    ok: true,
    email,
    amount,
    total_amount: newTotal,
    is_supporter: shouldActivate,
  });
}
