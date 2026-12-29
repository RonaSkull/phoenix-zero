import type { Metadata } from 'next';
import Link from 'next/link';

import { pilotPqcPriceLabel } from '../../lib/pilot-pqc';
import { alternatesFor, withLang } from '../../lib/i18n';
import { resolveLang } from '../../lib/i18n-server';
import { LanguageToggle, SiteFooter } from '../_components/SiteChrome';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Preços — Phoenix Zero',
  description: 'Entrada pelo Piloto de Prontidão Pós-Quântica com preço fixo; tier enterprise Platform Access para escopo contínuo.',
  alternates: alternatesFor('/pricing')
};

const card: React.CSSProperties = {
  border: '1px solid rgba(255,255,255,0.10)',
  borderRadius: 14,
  padding: 16,
  background: 'rgba(0,0,0,0.16)',
  display: 'grid',
  gap: 10
};

export default function PricingPage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const lang = resolveLang(searchParams, 'pt');
  const priceLabel = pilotPqcPriceLabel();
  const t = lang === 'en' ? {
    title: 'Pricing', intro: 'Start with the fixed-scope pilot. The enterprise tier exists for continuous operation — it is not the entry price.',
    rec: 'RECOMMENDED ENTRY', pilot: 'Post-Quantum Readiness Pilot',
    p1: '2–3 weeks, 1 real flow', p2: 'Cryptographic inventory + hybrid Ed25519+SPHINCS+ proofs', p3: 'One-page disclosure + public test vectors', p4: 'Fixed price, no monthly fee in this scope', buy: 'Purchase the pilot →',
    ent: 'ENTERPRISE', entPrice: 'from US$ 15,000/month + US$ 12,000 activation',
    e1: 'Continuous proof and settlement capacity', e2: 'Scope and SLA defined by contract', e3: 'Assisted contracting, after the pilot or a technical assessment', entCta: 'Talk about enterprise →',
    ppe: 'PER EXECUTION', ppeBody: 'Agents pay per execution with a verifiable proof. Per-operation pricing via the pricing API, prepaid.',
    ppeCta: 'See Pay-Per-Execution →', wizard: 'Contextual pricing wizard →',
    foot: <>No dead ends: <Link href="/demo?lang=en">demo</Link> · <Link href="/proofs">public proofs</Link> · <Link href="/faq">FAQ</Link></>
  } : {
    title: 'Preços', intro: 'Comece pelo piloto de escopo fechado. O tier enterprise existe para operação contínua — não é o preço de entrada.',
    rec: 'ENTRADA RECOMENDADA', pilot: 'Piloto de Prontidão Pós-Quântica',
    p1: '2–3 semanas, 1 fluxo real', p2: 'Inventário criptográfico + provas híbridas Ed25519+SPHINCS+', p3: 'Disclosure de 1 página + test vectors públicos', p4: 'Preço fixo, sem mensalidade neste escopo', buy: 'Contratar o piloto →',
    ent: 'ENTERPRISE', entPrice: 'a partir de US$ 15,000/mês + ativação de US$ 12,000',
    e1: 'Capacidade contínua de provas e settlement', e2: 'Escopo e SLA definidos em contrato', e3: 'Contratação assistida, após o piloto ou avaliação técnica', entCta: 'Falar sobre enterprise →',
    ppe: 'POR EXECUÇÃO', ppeBody: 'Agentes pagam por execução com prova verificável. Preço por operação via API de pricing, prepaid.',
    ppeCta: 'Ver Pay-Per-Execution →', wizard: 'Wizard de pricing contextual →',
    foot: <>Sem beco sem saída: <Link href="/demo">demo</Link> · <Link href="/proofs">provas públicas</Link> · <Link href="/faq">FAQ</Link></>
  };
  return (
    <main className="pz-shell pz-shell--mono">
      <div className="pz-grid" />
      <div className="pz-glow" />
      <div className="pz-container">
        <section className="pz-card-flat" style={{ maxWidth: 980, width: '100%', margin: '14px auto 0 auto', display: 'grid', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}><LanguageToggle lang={lang} path="/pricing" /></div>
          <div style={{ display: 'grid', gap: 8 }}>
            <h1 style={{ margin: 0, fontSize: 'clamp(24px, 3.4vw, 36px)', lineHeight: 1.1 }}>{t.title}</h1>
            <p style={{ margin: 0, color: 'rgba(255,255,255,0.78)', lineHeight: 1.65, maxWidth: 860 }}>
              {t.intro}
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
            <div style={{ ...card, border: '1px solid rgba(34,197,94,0.45)' }}>
              <div style={{ opacity: 0.75, fontSize: 13, letterSpacing: 0.4 }}>{t.rec}</div>
              <strong style={{ fontSize: 20 }}>{t.pilot}</strong>
              <div style={{ fontSize: 28, fontWeight: 900 }}>{priceLabel}</div>
              <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7, color: 'rgba(255,255,255,0.82)' }}>
                <li>{t.p1}</li>
                <li>{t.p2}</li>
                <li>{t.p3}</li>
                <li>{t.p4}</li>
              </ul>
              <Link href={withLang('/piloto-pqc', lang)} style={{ fontWeight: 900 }}>
                {t.buy}
              </Link>
            </div>

            <div style={card}>
              <div style={{ opacity: 0.75, fontSize: 13, letterSpacing: 0.4 }}>ENTERPRISE</div>
              <strong style={{ fontSize: 20 }}>Platform Access</strong>
              <div style={{ fontSize: 20, fontWeight: 800 }}>{t.entPrice}</div>
              <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7, color: 'rgba(255,255,255,0.82)' }}>
                <li>{t.e1}</li>
                <li>{t.e2}</li>
                <li>{t.e3}</li>
              </ul>
              <Link href="/enterprise-demo">{t.entCta}</Link>
            </div>

            <div style={card}>
              <div style={{ opacity: 0.75, fontSize: 13, letterSpacing: 0.4 }}>{t.ppe}</div>
              <strong style={{ fontSize: 20 }}>Pay-Per-Execution</strong>
              <p style={{ margin: 0, lineHeight: 1.65, color: 'rgba(255,255,255,0.82)' }}>
                {t.ppeBody}
              </p>
              <Link href="/ppe">{t.ppeCta}</Link>
              <Link href="/pricing/observe">{t.wizard}</Link>
            </div>
          </div>

          <p style={{ margin: 0, opacity: 0.72, fontSize: 13, lineHeight: 1.6 }}>
            {t.foot}
          </p>
          <SiteFooter lang={lang} />
        </section>
      </div>
    </main>
  );
}
