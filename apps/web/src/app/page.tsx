import Link from 'next/link';
import { headers } from 'next/headers';
import { listPaymentProofs } from '../lib/payment-proofs';
import { toPublicGuaranteeProof } from '../lib/guarantee-proofs';
import { withLang } from '../lib/i18n';
import { resolveLang } from '../lib/i18n-server';
import { LanguageToggle, SiteFooter } from './_components/SiteChrome';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function formatAmountMinorForDisplay(amountMinor: number, currency: string): string {
  const minor = typeof amountMinor === 'number' && Number.isFinite(amountMinor) ? Math.max(0, Math.trunc(amountMinor)) : 0;
  const code = String(currency || '').trim() || 'USD';
  try {
    const nf = new Intl.NumberFormat('en-US', { style: 'currency', currency: code });
    const digits = Math.max(0, Math.min(8, Math.trunc(nf.resolvedOptions().maximumFractionDigits ?? 2)));
    const major = minor / Math.pow(10, digits);
    const formatted = nf.format(major);
    return `${formatted} (${code})`;
  } catch {
    return `${minor} (${code})`;
  }
}

function displayTaskType(taskType: string): string {
  const t = String(taskType || '').trim();
  if (!t) return 'demo_execution';
  if (/^protect_/i.test(t)) return 'demo_execution';
  if (/^stamp_/i.test(t)) return 'demo_execution';
  return t;
}

export default async function HomePage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const lang = resolveLang(searchParams, 'pt');
  const t = lang === 'en' ? {
    kicker: 'Sovereign PPE', enterpriseDemo: 'Enterprise Demo', proofs: 'Proofs', pilot: 'PQC Pilot', pricing: 'Pricing',
    h1a: 'Crypto settlement', h1b: 'with verifiable proofs per transaction.',
    intro: <>Every confirmed settlement event can produce a public proof that anyone can verify at <code>/verify/&lt;proofId&gt;</code>. We focus on verifiable evidence (proof URLs, hardening, idempotency) instead of unprovable ROI claims.</>,
    pilotCta: 'Start with the Post-Quantum Readiness Pilot — fixed scope, fixed price →',
    whatYouGet: 'What you get', w1: 'Public audit trail: proofs page + JSON verification', w2: 'Webhook ordering + idempotency hardening', w3: 'Settlement state with revert on refund events',
    proofsBody: <>Public proofs live at <Link href="/proofs">/proofs</Link>. A single proof can be verified at <code>/verify/&lt;proofId&gt;</code>.</>,
    settleTitle: 'Settlement assurance', settleBody: 'Liquidação somente em cripto. Este serviço foca em geração de provas, ordenação e estado de liquidação determinístico.',
    verifyTitle: 'How to verify', verifyBody: <>Open <Link href="/proofs">/proofs</Link>, pick a proof, then share the link. Works on mobile — no app required.</>,
    evidence: 'Evidence', evidenceBody: <>Hardening suite: <strong>23/23</strong>. suiteRunId: <code>hardening_2026-02-04T23-45-27-845Z</code>. <Link href="/hardening">See test list</Link>.</>,
    cryptos: 'Supported cryptos (enterprise set)', chains: 'Chains', settleTime: 'Settlement time', minTest: 'Min test amount', status: 'Status',
    varies: 'Varies (pair + fees)', supported: '✅ Supported (via liquidity provider)',
    minNote: 'Min test amount depends on the pay/outcome currency pair and current network fees. Crypto-agnostic architecture — settlement powered by liquidity providers.',
    mobile: 'Mobile proof verification', mobileBody: <>Scan a QR code or open <code>/verify/&lt;proofId&gt;</code> — no app required.</>,
    noProofs: 'Ainda não há provas públicas. Gere uma pelo fluxo de demo e atualize a página.',
    qrDisabled: 'QR desativado (defina PHOENIX_ZERO_PUBLIC_BASE_URL)', scan: 'Escaneie para abrir /verify no celular',
    verifyProof: 'Verify a Proof', bookDemo: 'Book Technical Demo', faq: 'Enterprise FAQ'
  } : {
    kicker: 'PPE Soberano', enterpriseDemo: 'Demo Enterprise', proofs: 'Provas', pilot: 'Piloto PQC', pricing: 'Preços',
    h1a: 'Liquidação em cripto', h1b: 'com provas verificáveis por transação.',
    intro: <>Cada evento de liquidação confirmado pode gerar uma prova pública que qualquer pessoa verifica em <code>/verify/&lt;proofId&gt;</code>. Focamos em evidência verificável (URLs de prova, hardening, idempotência) em vez de promessas de ROI não comprováveis.</>,
    pilotCta: 'Comece pelo Piloto de Prontidão Pós-Quântica — escopo fechado, preço fixo →',
    whatYouGet: 'O que você recebe', w1: 'Trilha de auditoria pública: página de provas + verificação em JSON', w2: 'Ordenação de webhooks + hardening de idempotência', w3: 'Estado de liquidação com reversão em eventos de reembolso',
    proofsBody: <>As provas públicas ficam em <Link href="/proofs">/proofs</Link>. Uma prova individual pode ser verificada em <code>/verify/&lt;proofId&gt;</code>.</>,
    settleTitle: 'Garantia de liquidação', settleBody: 'Liquidação somente em cripto. Este serviço foca em geração de provas, ordenação e estado de liquidação determinístico.',
    verifyTitle: 'Como verificar', verifyBody: <>Abra <Link href="/proofs">/proofs</Link>, escolha uma prova e compartilhe o link. Funciona no celular — sem app.</>,
    evidence: 'Evidência', evidenceBody: <>Suíte de hardening: <strong>23/23</strong>. suiteRunId: <code>hardening_2026-02-04T23-45-27-845Z</code>. <Link href="/hardening">Ver lista de testes</Link>.</>,
    cryptos: 'Criptos suportadas (conjunto enterprise)', chains: 'Redes', settleTime: 'Tempo de liquidação', minTest: 'Valor mínimo de teste', status: 'Status',
    varies: 'Varia (par + taxas)', supported: '✅ Suportado (via provedor de liquidez)',
    minNote: 'O valor mínimo de teste depende do par de moedas e das taxas de rede atuais. Arquitetura agnóstica de cripto — liquidação via provedores de liquidez.',
    mobile: 'Verificação de prova no celular', mobileBody: <>Escaneie um QR code ou abra <code>/verify/&lt;proofId&gt;</code> — sem app.</>,
    noProofs: 'Ainda não há provas públicas. Gere uma pelo fluxo de demo e atualize a página.',
    qrDisabled: 'QR desativado (defina PHOENIX_ZERO_PUBLIC_BASE_URL)', scan: 'Escaneie para abrir /verify no celular',
    verifyProof: 'Verificar uma prova', bookDemo: 'Agendar demo técnica', faq: 'FAQ Enterprise'
  };
  const h = await headers();
  const host = String(h.get('x-forwarded-host') || h.get('host') || '').trim();
  const proto = String(h.get('x-forwarded-proto') || 'https').trim() || 'https';
  const baseUrl = host ? `${proto}://${host}` : '';
  const publicBaseUrl = String(process.env.PHOENIX_ZERO_PUBLIC_BASE_URL || '').trim();
  const qrBaseUrl = publicBaseUrl || baseUrl;
  const qrDisabled = !qrBaseUrl || /^https?:\/\/(localhost|127\.0\.0\.1)(:|$)/i.test(qrBaseUrl);

  const raw = await listPaymentProofs({ status: 'paid_confirmed', limit: 8 });
  const proofs = raw
    .map((p) => toPublicGuaranteeProof(p))
    .filter((p) => {
      if (!p) return false;
      const provider = String((p as any).payment?.provider || '').toLowerCase();
      const currency = String((p as any).payment?.currency || '').toUpperCase();
      if (provider === 'pix') return false;
      if (currency === 'BRL') return false;
      return true;
    })
    .slice(0, 1);

  return (
    <main className="pz-shell pz-shell--mono pz-shell--scroll">
      <div className="pz-grid" />
      <div className="pz-glow" />

      <div className="pz-container" style={{ paddingTop: 14, paddingBottom: 18 }}>
        <div className="pz-topline">
          <div className="pz-kicker">{t.kicker}</div>
          <div className="pz-rule" />
        </div>

        <nav style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginTop: 10 }}>
          <Link href="/enterprise-demo" className="pz-btn" style={{ textDecoration: 'none' }}>
            {t.enterpriseDemo}
          </Link>
          <Link href="/proofs" className="pz-btn pz-btn-ghost" style={{ textDecoration: 'none' }}>
            {t.proofs}
          </Link>
          <span style={{ marginLeft: 'auto' }}><LanguageToggle lang={lang} path="/" /></span>
          <details style={{ position: 'relative' }}>
            <summary
              className="pz-btn pz-btn-ghost"
              style={{
                listStyle: 'none',
                cursor: 'pointer',
                opacity: 0.85,
                userSelect: 'none',
                paddingLeft: 12,
                paddingRight: 12
              }}
            >
              <span style={{ display: 'inline-flex', flexDirection: 'column', gap: 4, alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ width: 18, height: 2, background: 'rgba(255,255,255,0.72)', borderRadius: 999 }} />
                <span style={{ width: 18, height: 2, background: 'rgba(255,255,255,0.72)', borderRadius: 999 }} />
                <span style={{ width: 18, height: 2, background: 'rgba(255,255,255,0.72)', borderRadius: 999 }} />
              </span>
            </summary>
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: 'calc(100% + 8px)',
                minWidth: 220,
                borderRadius: 14,
                border: '1px solid rgba(255,255,255,0.12)',
                background: 'rgba(8, 10, 18, 0.96)',
                padding: 8,
                display: 'grid',
                gap: 6,
                zIndex: 40
              }}
            >
              <Link href="/ai-agents" className="pz-btn pz-btn-ghost" style={{ textDecoration: 'none', justifyContent: 'flex-start' }}>
                AI Agents
              </Link>
              <Link href={withLang('/piloto-pqc', lang)} className="pz-btn pz-btn-ghost" style={{ textDecoration: 'none', justifyContent: 'flex-start' }}>
                {t.pilot}
              </Link>
              <Link href={withLang('/pricing', lang)} className="pz-btn pz-btn-ghost" style={{ textDecoration: 'none', justifyContent: 'flex-start' }}>
                {t.pricing}
              </Link>
              <Link href="/faq" className="pz-btn pz-btn-ghost" style={{ textDecoration: 'none', justifyContent: 'flex-start' }}>
                FAQ
              </Link>
            </div>
          </details>
        </nav>

        <section className="pz-card-flat" style={{ maxWidth: 980, width: '100%', margin: '14px auto 0 auto', display: 'grid', gap: 12 }}>
          <div style={{ display: 'grid', gap: 8 }}>
            <h1 style={{ margin: 0, fontSize: 'clamp(22px, 3.2vw, 36px)', lineHeight: 1.08, maxWidth: 860 }}>
              {t.h1a}
              <br />
              {t.h1b}
            </h1>
            <p style={{ margin: 0, color: 'rgba(255,255,255,0.72)', fontSize: 15, lineHeight: 1.65, maxWidth: 920 }}>
{t.intro}
            </p>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.65 }}>
              <Link href={withLang('/piloto-pqc', lang)} style={{ fontWeight: 900 }}>
                {t.pilotCta}
              </Link>
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <Link
              href="/hardening"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 12px',
                borderRadius: 14,
                border: '1px solid rgba(255,255,255,0.14)',
                background: 'rgba(0,0,0,0.25)',
                textDecoration: 'none',
                color: 'inherit'
              }}
            >
              <div style={{ width: 10, height: 10, borderRadius: 999, background: '#22c55e' }} />
              <div style={{ display: 'grid', lineHeight: 1.2 }}>
                <div style={{ fontWeight: 800 }}>Hardening 23/23</div>
                <div style={{ opacity: 0.75, fontSize: 12 }}>
                  suiteRunId: <code>hardening_2026-02-04T23-45-27-845Z</code>
                </div>
              </div>
            </Link>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12, marginTop: 8 }}>
            <div style={{ display: 'grid', gap: 8, border: '1px solid rgba(255,255,255,0.10)', borderRadius: 14, padding: 12, background: 'rgba(0,0,0,0.16)' }}>
              <div className="pz-field-label">{t.whatYouGet}</div>
              <ul style={{ margin: 0, paddingLeft: 18, color: 'rgba(255,255,255,0.78)', lineHeight: 1.75 }}>
                <li>{t.w1}</li>
                <li>{t.w2}</li>
                <li>{t.w3}</li>
              </ul>
            </div>

            <div style={{ display: 'grid', gap: 8, border: '1px solid rgba(255,255,255,0.10)', borderRadius: 14, padding: 12, background: 'rgba(0,0,0,0.16)' }}>
              <div className="pz-field-label">{t.proofs}</div>
              <div style={{ color: 'rgba(255,255,255,0.78)', lineHeight: 1.65 }}>
{t.proofsBody}
              </div>
            </div>

            <div style={{ display: 'grid', gap: 8, border: '1px solid rgba(255,255,255,0.10)', borderRadius: 14, padding: 12, background: 'rgba(0,0,0,0.16)' }}>
              <div className="pz-field-label">{t.settleTitle}</div>
              <div style={{ color: 'rgba(255,255,255,0.78)', lineHeight: 1.65 }}>
                {t.settleBody}
              </div>
            </div>

            <div style={{ display: 'grid', gap: 8, border: '1px solid rgba(255,255,255,0.10)', borderRadius: 14, padding: 12, background: 'rgba(0,0,0,0.16)' }}>
              <div className="pz-field-label">{t.verifyTitle}</div>
              <div style={{ color: 'rgba(255,255,255,0.78)', lineHeight: 1.65 }}>
{t.verifyBody}
              </div>
            </div>

            <div style={{ display: 'grid', gap: 8, border: '1px solid rgba(255,255,255,0.10)', borderRadius: 14, padding: 12, background: 'rgba(0,0,0,0.16)' }}>
              <div className="pz-field-label">{t.evidence}</div>
              <div style={{ color: 'rgba(255,255,255,0.78)', lineHeight: 1.65 }}>
{t.evidenceBody}
              </div>
            </div>
          </div>

          <section style={{ marginTop: 10, borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 12 }}>
            <div className="pz-field-label">{t.cryptos}</div>
            <div style={{ marginTop: 8, overflowX: 'auto', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 14 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 720 }}>
                <thead>
                  <tr style={{ background: 'rgba(0,0,0,0.25)' }}>
                    <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, letterSpacing: 0.4 }}>Crypto</th>
                    <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, letterSpacing: 0.4 }}>{t.chains}</th>
                    <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, letterSpacing: 0.4 }}>{t.settleTime}</th>
                    <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, letterSpacing: 0.4 }}>{t.minTest}</th>
                    <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, letterSpacing: 0.4 }}>{t.status}</th>
                  </tr>
                </thead>
                <tbody style={{ color: 'rgba(255,255,255,0.78)' }}>
                  {[
                    { c: 'USDC', chains: 'ETH, POLY, SOL, AVAX', t: '2–5 min', min: t.varies, s: t.supported },
                    { c: 'USDT', chains: 'ETH, TRX, POLY', t: '2–10 min', min: t.varies, s: t.supported },
                    { c: 'BTC', chains: 'BTC mainnet', t: '30–60 min', min: t.varies, s: t.supported },
                    { c: 'ETH', chains: 'ETH mainnet', t: '2–5 min', min: t.varies, s: t.supported },
                    { c: 'DAI', chains: 'ETH, POLY', t: '2–5 min', min: t.varies, s: t.supported },
                    { c: 'SOL', chains: 'Solana', t: '< 1 min', min: t.varies, s: t.supported },
                    { c: 'BNB', chains: 'BSC', t: '1–3 min', min: t.varies, s: t.supported }
                  ].map((r) => (
                    <tr key={r.c} style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                      <td style={{ padding: '10px 12px', fontWeight: 800, color: 'rgba(255,255,255,0.9)' }}>{r.c}</td>
                      <td style={{ padding: '10px 12px' }}>{r.chains}</td>
                      <td style={{ padding: '10px 12px' }}>{r.t}</td>
                      <td style={{ padding: '10px 12px' }}>{r.min}</td>
                      <td style={{ padding: '10px 12px' }}>{r.s}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ marginTop: 8, fontSize: 13, color: 'rgba(255,255,255,0.7)', lineHeight: 1.6 }}>
{t.minNote}
            </div>
          </section>

          <section style={{ marginTop: 12, borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 12 }}>
            <div className="pz-field-label">{t.mobile}</div>
            <div style={{ marginTop: 8, color: 'rgba(255,255,255,0.78)', lineHeight: 1.65 }}>
{t.mobileBody}
            </div>

            {proofs.length <= 0 ? (
              <div style={{ marginTop: 10, color: 'rgba(255,255,255,0.65)', fontSize: 13 }}>
                {t.noProofs}
              </div>
            ) : (
              <div style={{ marginTop: 10, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
                {proofs.map((p) => {
                  const proofId = p!.proofId;
                  const url = !qrDisabled ? `${qrBaseUrl}/verify/${encodeURIComponent(proofId)}` : '';
                  const qr = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(url)}`;
                  return (
                    <a
                      key={proofId}
                      href={`/verify/${encodeURIComponent(proofId)}`}
                      style={{
                        display: 'grid', gap: 10, textDecoration: 'none', color: 'inherit',
                        border: '1px solid rgba(255,255,255,0.12)', borderRadius: 14, padding: 12
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                        <div style={{ fontWeight: 900 }}>{displayTaskType(p!.task.taskType)}</div>
                        <div style={{ opacity: 0.8, fontSize: 12 }}>{formatAmountMinorForDisplay(p!.payment.amountCents, p!.payment.currency)}</div>
                      </div>
                      <div style={{ opacity: 0.75, fontSize: 12, overflowWrap: 'anywhere' }}>
                        proofId: <code>{proofId}</code>
                      </div>
                      <div style={{ display: 'grid', placeItems: 'center' }}>
                        {url ? (
                          <img src={qr} alt={`QR to verify ${proofId}`} width={220} height={220} style={{ borderRadius: 12 }} />
                        ) : (
                          <div style={{ padding: 12, borderRadius: 12, border: '1px solid rgba(255,255,255,0.12)', width: 220, textAlign: 'center', fontSize: 12, opacity: 0.8 }}>
                            {t.qrDisabled}
                          </div>
                        )}
                      </div>
                      <div style={{ opacity: 0.75, fontSize: 12 }}>{t.scan}</div>
                    </a>
                  );
                })}
              </div>
            )}
          </section>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', paddingTop: 2 }}>
            <Link href="/proofs" className="pz-btn pz-btn-primary" style={{ textDecoration: 'none' }}>
              {t.verifyProof}
            </Link>
            <Link href="/enterprise-demo" className="pz-btn" style={{ textDecoration: 'none', opacity: 0.9 }}>
              {t.bookDemo}
            </Link>
            <Link href="/faq" className="pz-btn" style={{ textDecoration: 'none', opacity: 0.9 }}>
              {t.faq}
            </Link>
          </div>
          <SiteFooter lang={lang} />
        </section>
      </div>
    </main>
  );
}
