import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { recordDemoRequest } from '../../../../lib/demo-requests';
import { createPaymentIntent, getPaymentIntentById } from '../../../../lib/payments';
import { PILOT_PQC_OPERATION, pilotPqcPriceCents, pilotPqcPriceUsd } from '../../../../lib/pilot-pqc';
import { postgresEnabled, readKvJson, writeKvJson } from '../../../../lib/pg-kv';
import { getClientIp, rateLimitOk } from '../../../../lib/rate-limit';
import { createTenant } from '../../../../lib/tenants';
import { phoenixZeroTmpDir } from '../../../../lib/tmp-dir';

export const runtime = 'nodejs';

// Checkout público do Piloto de Prontidão Pós-Quântica.
// Preço: só do servidor (env PHOENIX_ZERO_PILOT_PQC_PRICE_USD, default
// US$ 4.900). Qualquer amount/price do cliente é ignorado; desconto ou
// cupom é rejeitado (desconto autônomo = 0%). Sem provedor configurado,
// falha fechado e captura o lead — nunca finge cobrança.

type PilotCheckoutDb = {
  version: 1;
  records: Record<string, { paymentId: string; tenantId: string; emailHash: string; createdAt: string }>;
};

function headers(extra: Record<string, string> = {}): Record<string, string> {
  return { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra };
}

function sha256Hex(input: string): string {
  return createHash('sha256').update(input, 'utf8').digest('hex');
}

function isValidEmail(email: string): boolean {
  return email.length <= 160 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
}

async function loadDb(): Promise<PilotCheckoutDb> {
  const fromPg = postgresEnabled() ? await readKvJson<PilotCheckoutDb>('pilot-pqc-checkouts') : null;
  if (fromPg && fromPg.version === 1 && fromPg.records) return fromPg;
  try {
    const txt = await readFile(join(phoenixZeroTmpDir(), 'pilot-pqc-checkouts.json'), 'utf8');
    const json = JSON.parse(txt) as PilotCheckoutDb;
    if (json && json.version === 1 && json.records) return json;
  } catch {
    // sem registro ainda
  }
  return { version: 1, records: {} };
}

async function saveDb(db: PilotCheckoutDb): Promise<void> {
  if (postgresEnabled()) {
    await writeKvJson('pilot-pqc-checkouts', db);
    return;
  }
  await mkdir(phoenixZeroTmpDir(), { recursive: true });
  await writeFile(join(phoenixZeroTmpDir(), 'pilot-pqc-checkouts.json'), JSON.stringify(db, null, 2) + '\n', 'utf8');
}

async function alertOwner(text: string): Promise<void> {
  const ownerChatId = String(process.env.PHOENIX_ZERO_OWNER_TELEGRAM_CHAT_ID || '').trim();
  const botToken = String(process.env.TELEGRAM_BOT_TOKEN || '').trim();
  if (!ownerChatId || !botToken) return;
  await fetch(`https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: ownerChatId, text })
  }).catch(() => null);
}

function providerReady(): boolean {
  if (String(process.env.PHOENIX_ZERO_ALLOW_MOCK_PAYMENTS || '').trim() === '1') return true;
  const cryptoProvider = String(process.env.PAYMENTS_CRYPTO_PROVIDER || 'nowpayments').trim().toLowerCase();
  return cryptoProvider === 'nowpayments' && Boolean(String(process.env.NOWPAYMENTS_API_KEY || '').trim());
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = rateLimitOk({ key: `PHOENIX_ZERO_PILOT_PQC_CHECKOUT_RPM:ip:${ip}`, rpm: 6 });
  if (!rl.ok) {
    return Response.json(
      { ok: false, reasonCode: 'RATE_LIMITED', message: 'Muitas tentativas. Aguarde um minuto e tente de novo.' },
      { status: 429, headers: headers({ 'Retry-After': String(rl.retryAfterSeconds) }) }
    );
  }

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== 'object') {
    return Response.json({ ok: false, reasonCode: 'INVALID_JSON', message: 'Corpo inválido.' }, { status: 400, headers: headers() });
  }

  // Desconto autônomo = 0%: nenhum parâmetro de desconto/cupom é aceito.
  for (const key of Object.keys(body)) {
    if (/discount|coupon|promo|desconto|cupom/i.test(key)) {
      return Response.json(
        { ok: false, reasonCode: 'DISCOUNT_NOT_ACCEPTED', message: 'O piloto tem preço fixo; desconto não é aplicado neste checkout.' },
        { status: 400, headers: headers() }
      );
    }
  }

  if (body.acceptsTerms !== true) {
    return Response.json(
      { ok: false, reasonCode: 'TERMS_NOT_ACCEPTED', message: 'Aceite os Termos de Uso e a Política de Privacidade para continuar. / Please accept the Terms of Use and Privacy Policy to continue.' },
      { status: 400, headers: headers() }
    );
  }

  const name = String(body.name || '').trim();
  const company = String(body.company || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  // body.amount / body.price / body.amountCents são deliberadamente ignorados.

  const missing: string[] = [];
  if (!name) missing.push('name');
  if (!company) missing.push('company');
  if (!email) missing.push('email');
  if (missing.length > 0) {
    return Response.json(
      { ok: false, reasonCode: 'MISSING_FIELDS', message: 'Preencha nome, empresa e e-mail.', missingFields: missing },
      { status: 400, headers: headers() }
    );
  }
  if (!isValidEmail(email) || name.length > 120 || company.length > 160) {
    return Response.json({ ok: false, reasonCode: 'INVALID_FIELDS', message: 'Dados inválidos.' }, { status: 400, headers: headers() });
  }

  const idempotencyKey = String(req.headers.get('x-idempotency-key') || '').trim();
  const emailHash = sha256Hex(email);
  const recordKey = idempotencyKey ? sha256Hex(`${emailHash}:${idempotencyKey}`) : '';

  if (recordKey) {
    const db = await loadDb();
    const existing = db.records[recordKey];
    if (existing) {
      const intent = await getPaymentIntentById(existing.paymentId);
      if (intent) {
        return Response.json(
          {
            ok: true,
            idempotentReplay: true,
            paymentId: intent.id,
            status: intent.status,
            provider: intent.provider,
            amountCents: intent.amountCents,
            currency: intent.currency,
            checkoutUrl: intent.checkoutUrl,
            instructions: intent.instructions,
            statusUrl: `/piloto-pqc/sucesso?paymentId=${encodeURIComponent(intent.id)}`
          },
          { status: 200, headers: headers() }
        );
      }
    }
  }

  // Lead sempre registrado: mesmo sem provedor, o interesse não se perde.
  const lead = await recordDemoRequest({
    name,
    email,
    company,
    source: 'piloto-pqc',
    message: `Piloto de Prontidão Pós-Quântica — US$ ${pilotPqcPriceUsd()}`,
    ip,
    userAgent: req.headers.get('user-agent') || undefined
  }).catch(() => null);

  if (!providerReady()) {
    await alertOwner(
      [
        'Lead piloto PQC (checkout sem provedor configurado)',
        `Empresa: ${company.slice(0, 80)}`,
        `Nome: ${name.slice(0, 80)}`,
        `Email: ${email.slice(0, 120)}`,
        `Preço: US$ ${pilotPqcPriceUsd()}`,
        lead ? `requestId: ${lead.id}` : ''
      ]
        .filter(Boolean)
        .join('\n')
    );
    return Response.json(
      {
        ok: false,
        reasonCode: 'PAYMENT_PROVIDER_NOT_CONFIGURED',
        message:
          'O pagamento online do piloto ainda não está ativo nesta instância. Registramos seu interesse e entraremos em contato para concluir a contratação. Nenhuma cobrança foi feita.',
        leadCaptured: Boolean(lead),
        requestId: lead?.id,
        amountCents: pilotPqcPriceCents(),
        currency: 'USD'
      },
      { status: 503, headers: headers() }
    );
  }

  const created = await createTenant({
    name,
    companyName: company,
    clientType: 'pilot_pqc',
    sector: 'pilot_pqc',
    country: 'unknown',
    kycStatus: 'light',
    currency: 'USD',
    pricingProfile: 'default',
    commissionProfile: 'default',
    taxProfile: 'default'
  });
  if (!created.ok) {
    return Response.json(
      { ok: false, reasonCode: 'TENANT_CREATE_FAILED', message: 'Não foi possível iniciar o checkout. Seu interesse foi registrado.', leadCaptured: Boolean(lead) },
      { status: 500, headers: headers() }
    );
  }

  const out = await createPaymentIntent({
    tenantId: created.tenant.tenantId,
    pricingProfileId: 'default',
    currency: 'USD',
    providerHint: 'crypto',
    lineItems: [{ operation: PILOT_PQC_OPERATION, product: PILOT_PQC_OPERATION, units: 1 }]
  });

  if (!out.ok) {
    await alertOwner(`Lead piloto PQC com falha de checkout (${out.reason})\nEmpresa: ${company.slice(0, 80)}\nEmail: ${email.slice(0, 120)}`);
    return Response.json(
      {
        ok: false,
        reasonCode: out.reason,
        message: 'Não foi possível gerar a cobrança agora. Seu interesse foi registrado e entraremos em contato. Nenhuma cobrança foi feita.',
        leadCaptured: Boolean(lead),
        requestId: lead?.id
      },
      { status: 503, headers: headers() }
    );
  }

  const intent = out.intent;
  if (intent.amountCents !== pilotPqcPriceCents() || intent.currency !== 'USD') {
    return Response.json(
      { ok: false, reasonCode: 'AMOUNT_MISMATCH', message: 'Valor divergente do preço do piloto; checkout abortado sem cobrança.' },
      { status: 500, headers: headers() }
    );
  }

  if (recordKey) {
    const db = await loadDb();
    db.records[recordKey] = {
      paymentId: intent.id,
      tenantId: created.tenant.tenantId,
      emailHash,
      createdAt: new Date().toISOString()
    };
    await saveDb(db).catch(() => null);
  }

  await alertOwner(
    [
      'Checkout piloto PQC criado',
      `Empresa: ${company.slice(0, 80)}`,
      `Nome: ${name.slice(0, 80)}`,
      `Email: ${email.slice(0, 120)}`,
      `Valor: US$ ${pilotPqcPriceUsd()} via ${intent.provider} (${intent.status})`,
      `paymentId: ${intent.id}`
    ].join('\n')
  );

  return Response.json(
    {
      ok: true,
      paymentId: intent.id,
      status: intent.status,
      provider: intent.provider,
      amountCents: intent.amountCents,
      currency: intent.currency,
      checkoutUrl: intent.checkoutUrl,
      instructions: intent.instructions,
      statusUrl: `/piloto-pqc/sucesso?paymentId=${encodeURIComponent(intent.id)}`
    },
    { status: 200, headers: headers() }
  );
}
