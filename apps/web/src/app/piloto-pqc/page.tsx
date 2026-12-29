import type { Metadata } from 'next';
import Link from 'next/link';

import { pilotPqcPriceLabel } from '../../lib/pilot-pqc';
import PilotCheckoutForm from './PilotCheckoutForm';
import { alternatesFor, withLang } from '../../lib/i18n';
import { resolveLang } from '../../lib/i18n-server';
import { LanguageToggle, SiteFooter } from '../_components/SiteChrome';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Piloto de Prontidão Pós-Quântica — Phoenix Zero',
  description:
    'Piloto fechado de 2–3 semanas: inventário criptográfico de um fluxo, provas híbridas Ed25519+SPHINCS+, disclosure de uma página e test vectors públicos. Preço fixo.',
  alternates: alternatesFor('/piloto-pqc')
};

const card: React.CSSProperties = {
  border: '1px solid rgba(255,255,255,0.10)',
  borderRadius: 14,
  padding: 14,
  background: 'rgba(0,0,0,0.16)',
  display: 'grid',
  gap: 8
};

export default function PilotoPqcPage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const lang = resolveLang(searchParams, 'pt');
  const priceLabel = pilotPqcPriceLabel();
  const t = lang === 'en' ? {
    kicker: 'ENTRY OFFER · FIXED SCOPE · FIXED PRICE', title: 'Post-Quantum Readiness Pilot',
    intro: <>In <strong>2–3 weeks</strong>, your operation moves from post-quantum narrative to verifiable evidence: cryptographic inventory of a real flow, hybrid <strong>Ed25519 + SPHINCS+</strong> proofs in that flow, a one-page disclosure and test vectors anyone can check independently.</>,
    priceNote: 'fixed pilot price, no monthly fee in this scope',
    included: 'What is included',
    i1: <>Cryptographic inventory of <strong>1 flow</strong> chosen with you (algorithms, keys, exposure, cost)</>,
    i2: 'Hybrid Ed25519+SPHINCS+ proofs issued and verifiable in that flow',
    i3: 'One-page disclosure: what is already post-quantum, what is missing, and dates',
    i4: 'Public test vectors for independent verification', i5: 'Delivery session with prioritised next steps',
    notTitle: 'What it is not',
    n1: 'Not a certification or regulatory audit', n2: 'Does not guarantee listing, approval or compliance with any regulator',
    n3: 'Does not migrate the whole company: scope is one flow, on purpose', n4: 'Does not replace your team’s legal or security review',
    delTitle: 'Deliverables and timeline',
    d1: 'Timeline: 2–3 weeks from access to the chosen flow', d2: 'Inventory + disclosure as documents',
    d3: 'Proofs verifiable by URL/JSON and test vectors', d4: 'Prioritised list of what to close before scaling',
    buy: 'Purchase the pilot',
    foot: <>Want the evidence first? <Link href="/proofs">Public proofs</Link> · <Link href="/demo?lang=en">Demo</Link> · <Link href="/pricing?lang=en">Pricing</Link>. For continuous enterprise scope, the Platform Access tier remains available from the pricing page.</>
  } : {
    kicker: 'OFERTA DE ENTRADA · ESCOPO FECHADO · PREÇO FIXO', title: 'Piloto de Prontidão Pós-Quântica',
    intro: <>Em <strong>2–3 semanas</strong>, sua operação sai da narrativa pós-quântica e entra em evidência verificável: inventário criptográfico de um fluxo real, provas híbridas <strong>Ed25519 + SPHINCS+</strong> nesse fluxo, disclosure de uma página e test vectors que qualquer terceiro confere sozinho.</>,
    priceNote: 'preço fixo do piloto, sem mensalidade neste escopo',
    included: 'O que está incluído',
    i1: <>Inventário criptográfico de <strong>1 fluxo</strong> escolhido com você (algoritmos, chaves, exposição, custo)</>,
    i2: 'Provas híbridas Ed25519+SPHINCS+ emitidas e verificáveis nesse fluxo',
    i3: 'Documento de disclosure de 1 página: o que já é pós-quântico, o que falta e datas',
    i4: 'Test vectors públicos para verificação independente', i5: 'Sessão de entrega com próximos passos priorizados',
    notTitle: 'O que não é',
    n1: 'Não é certificação nem auditoria regulatória', n2: 'Não garante listagem, aprovação ou conformidade com qualquer regulador',
    n3: 'Não migra a empresa inteira: o escopo é um fluxo, de propósito', n4: 'Não substitui revisão jurídica ou de segurança do seu time',
    delTitle: 'Entregáveis e prazo',
    d1: 'Prazo: 2–3 semanas a partir do acesso ao fluxo escolhido', d2: 'Inventário + disclosure em documento',
    d3: 'Provas verificáveis por URL/JSON e test vectors', d4: 'Lista priorizada do que fechar antes de escalar',
    buy: 'Contratar o piloto',
    foot: <>Quer ver a evidência antes? <Link href="/proofs">Provas públicas</Link> · <Link href="/demo">Demo</Link> · <Link href="/pricing">Preços</Link>. Para escopo enterprise contínuo, o tier Platform Access continua disponível a partir da página de preços.</>
  };
  return (
    <main className="pz-shell pz-shell--mono">
      <div className="pz-grid" />
      <div className="pz-glow" />
      <div className="pz-container">
        <section className="pz-card-flat" style={{ maxWidth: 980, width: '100%', margin: '14px auto 0 auto', display: 'grid', gap: 16 }}>
          <div style={{ display: 'grid', gap: 8 }}>
            <div style={{ opacity: 0.75, fontSize: 13, letterSpacing: 0.4 }}>OFERTA DE ENTRADA · ESCOPO FECHADO · PREÇO FIXO</div>
            <h1 style={{ margin: 0, fontSize: 'clamp(24px, 3.4vw, 38px)', lineHeight: 1.08 }}>{t.title}</h1>
            <p style={{ margin: 0, color: 'rgba(255,255,255,0.78)', fontSize: 16, lineHeight: 1.65, maxWidth: 880 }}>
              Em <strong>2–3 semanas</strong>, sua operação sai da narrativa pós-quântica e entra em evidência verificável: inventário criptográfico de um
              fluxo real, provas híbridas <strong>Ed25519 + SPHINCS+</strong> nesse fluxo, disclosure de uma página e test vectors que qualquer terceiro
              confere sozinho.
            </p>
            <div style={{ fontSize: 28, fontWeight: 900 }}>
              {priceLabel} <span style={{ fontSize: 14, fontWeight: 600, opacity: 0.75 }}>preço fixo do piloto, sem mensalidade neste escopo</span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
            <div style={card}>
              <strong>{t.included}</strong>
              <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7, color: 'rgba(255,255,255,0.82)' }}>
                <li>{t.i1}</li>
                <li>{t.i2}</li>
                <li>{t.i3}</li>
                <li>{t.i4}</li>
                <li>{t.i5}</li>
              </ul>
            </div>
            <div style={card}>
              <strong>{t.notTitle}</strong>
              <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7, color: 'rgba(255,255,255,0.82)' }}>
                <li>{t.n1}</li>
                <li>{t.n2}</li>
                <li>{t.n3}</li>
                <li>{t.n4}</li>
              </ul>
            </div>
            <div style={card}>
              <strong>{t.delTitle}</strong>
              <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7, color: 'rgba(255,255,255,0.82)' }}>
                <li>{t.d1}</li>
                <li>{t.d2}</li>
                <li>{t.d3}</li>
                <li>{t.d4}</li>
              </ul>
            </div>
          </div>

          <div style={{ ...card, maxWidth: 560 }}>
            <strong>{t.buy}</strong>
            <PilotCheckoutForm priceLabel={priceLabel} lang={lang} />
          </div>

          <p style={{ margin: 0, opacity: 0.72, fontSize: 13, lineHeight: 1.6 }}>
            Quer ver a evidência antes? <Link href="/proofs">Provas públicas</Link> · <Link href="/demo">Demo</Link> ·{' '}
            <Link href="/pricing">Preços</Link>. Para escopo enterprise contínuo, o tier Platform Access continua disponível a partir da página de preços.
          </p>
          <SiteFooter lang={lang} />
        </section>
      </div>
    </main>
  );
}
