'use client';

import { useRef, useState } from 'react';

type Result =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'lead'; message: string }
  | { kind: 'checkout'; checkoutUrl?: string; instructions?: string; statusUrl: string };

export default function PilotCheckoutForm({ priceLabel, lang = 'pt' }: { priceLabel: string; lang?: 'pt' | 'en' }) {
  const t = lang === 'en' ? {
    name: 'Name', company: 'Company', email: 'Business e-mail',
    accept: <>I accept the <a href="/terms?lang=en" target="_blank" rel="noreferrer">Terms of Use</a> and the <a href="/privacy?lang=en" target="_blank" rel="noreferrer">Privacy Policy</a> (draft pending legal review).</>,
    loading: 'Creating checkout…', buy: `Purchase the pilot — ${priceLabel} (fixed price)`,
    note: 'The amount is set on the server and does not change in this form. If online payment is not yet active on this instance, we record your interest with no charge and contact you.',
    genericError: 'Could not complete right now. Please try again.', networkError: 'Network failure. Check your connection and try again.',
    created: 'Checkout created.', pay: 'Go to payment', status: 'Track payment status'
  } : {
    name: 'Nome', company: 'Empresa', email: 'E-mail corporativo',
    accept: <>Aceito os <a href="/termos" target="_blank" rel="noreferrer">Termos de Uso</a> e a <a href="/privacidade" target="_blank" rel="noreferrer">Política de Privacidade</a> (rascunho pendente de revisão jurídica).</>,
    loading: 'Gerando checkout…', buy: `Contratar o piloto — ${priceLabel} (preço fixo)`,
    note: 'O valor é definido no servidor e não muda neste formulário. Se o pagamento online ainda não estiver ativo nesta instância, registramos seu interesse sem nenhuma cobrança e entramos em contato.',
    genericError: 'Não foi possível concluir agora. Tente novamente.', networkError: 'Falha de rede. Verifique a conexão e tente novamente.',
    created: 'Checkout criado.', pay: 'Ir para o pagamento', status: 'Acompanhar o status do pagamento'
  };
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [result, setResult] = useState<Result>({ kind: 'idle' });
  const idempotencyKeyRef = useRef<string>('');

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `pilot-${Date.now()}-${Math.random()}`;
    }
    setResult({ kind: 'loading' });
    try {
      const res = await fetch('/api/pilot-pqc/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-idempotency-key': idempotencyKeyRef.current },
        body: JSON.stringify({ name, company, email, acceptsTerms: accepted, acceptsTermsVersion: '2026-12-28-draft', lang })
      });
      const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      if (res.ok && data?.ok) {
        setResult({
          kind: 'checkout',
          checkoutUrl: typeof data.checkoutUrl === 'string' ? data.checkoutUrl : undefined,
          instructions: typeof data.instructions === 'string' ? data.instructions : undefined,
          statusUrl: typeof data.statusUrl === 'string' ? data.statusUrl : '/piloto-pqc'
        });
        return;
      }
      const message = typeof data?.message === 'string' ? data.message : t.genericError;
      if (data?.leadCaptured) {
        setResult({ kind: 'lead', message });
      } else {
        setResult({ kind: 'error', message });
      }
    } catch {
      setResult({ kind: 'error', message: t.networkError });
    }
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: 12,
    border: '1px solid rgba(255,255,255,0.16)',
    background: 'rgba(0,0,0,0.25)',
    color: 'inherit'
  };

  return (
    <form onSubmit={onSubmit} style={{ display: 'grid', gap: 12 }}>
      <label style={{ display: 'grid', gap: 6 }}>
        <span>{t.name}</span>
        <input style={inputStyle} value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} autoComplete="name" />
      </label>
      <label style={{ display: 'grid', gap: 6 }}>
        <span>{t.company}</span>
        <input style={inputStyle} value={company} onChange={(e) => setCompany(e.target.value)} required maxLength={160} autoComplete="organization" />
      </label>
      <label style={{ display: 'grid', gap: 6 }}>
        <span>{t.email}</span>
        <input style={inputStyle} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={160} autoComplete="email" />
      </label>
      <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', lineHeight: 1.55, fontSize: 14 }}>
        <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} required style={{ marginTop: 3 }} />
        <span>{t.accept}</span>
      </label>
      <button
        type="submit"
        disabled={result.kind === 'loading' || !accepted}
        style={{
          padding: '12px 16px',
          borderRadius: 14,
          border: '1px solid rgba(255,255,255,0.2)',
          background: 'rgba(34,197,94,0.18)',
          color: 'inherit',
          fontWeight: 800,
          cursor: result.kind === 'loading' ? 'wait' : 'pointer'
        }}
      >
        {result.kind === 'loading' ? t.loading : t.buy}
      </button>
      <p style={{ margin: 0, opacity: 0.72, fontSize: 13, lineHeight: 1.55 }}>
        {t.note}
      </p>
      {result.kind === 'error' ? <p style={{ margin: 0, color: '#fca5a5', lineHeight: 1.55 }}>{result.message}</p> : null}
      {result.kind === 'lead' ? <p style={{ margin: 0, color: '#fde68a', lineHeight: 1.55 }}>{result.message}</p> : null}
      {result.kind === 'checkout' ? (
        <div style={{ display: 'grid', gap: 8, lineHeight: 1.55 }}>
          <p style={{ margin: 0 }}>{t.created} {result.instructions || ''}</p>
          {result.checkoutUrl ? (
            <a href={result.checkoutUrl} style={{ fontWeight: 800 }}>
              {t.pay}
            </a>
          ) : null}
          <a href={result.statusUrl}>{t.status}</a>
        </div>
      ) : null}
    </form>
  );
}
