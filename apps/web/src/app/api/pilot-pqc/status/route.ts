import { getPaymentIntentById, revalidatePaymentIntentFromProvider } from '../../../../lib/payments';
import { PILOT_PQC_OPERATION } from '../../../../lib/pilot-pqc';
import { getClientIp, rateLimitOk } from '../../../../lib/rate-limit';

export const runtime = 'nodejs';

// Status público do checkout do piloto: só expõe intents do piloto e só
// campos não sensíveis. O paymentId é aleatório (12 bytes) e funciona
// como capability de leitura do próprio comprador.

export async function GET(req: Request) {
  const ip = getClientIp(req);
  const rl = rateLimitOk({ key: `PHOENIX_ZERO_PILOT_PQC_STATUS_RPM:ip:${ip}`, rpm: 60 });
  if (!rl.ok) {
    return Response.json(
      { ok: false, reasonCode: 'RATE_LIMITED' },
      { status: 429, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  const paymentId = String(new URL(req.url).searchParams.get('paymentId') || '').trim();
  if (!paymentId) {
    return Response.json(
      { ok: false, reasonCode: 'MISSING_PAYMENT_ID' },
      { status: 400, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } }
    );
  }

  let intent = await getPaymentIntentById(paymentId);
  const isPilot = Boolean(intent?.lineItems?.some((li) => String(li?.operation || '').trim().toLowerCase() === PILOT_PQC_OPERATION));
  if (!intent || !isPilot) {
    return Response.json(
      { ok: false, reasonCode: 'NOT_FOUND' },
      { status: 404, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } }
    );
  }

  if (intent.status === 'pending') {
    const r = await revalidatePaymentIntentFromProvider({ paymentId }).catch(() => null);
    if (r && r.ok) intent = r.intent;
  }

  return Response.json(
    {
      ok: true,
      paymentId: intent.id,
      status: intent.status,
      provider: intent.provider,
      amountCents: intent.amountCents,
      currency: intent.currency,
      checkoutUrl: intent.checkoutUrl,
      instructions: intent.instructions
    },
    { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } }
  );
}
