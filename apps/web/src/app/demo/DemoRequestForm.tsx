'use client';

import { useMemo, useState } from 'react';

type ApiOk = { ok: true; requestId: string; createdAt: string };
type ApiErr = { ok: false; reasonCode?: string; message?: string; missingFields?: string[] };

type ApiRes = ApiOk | ApiErr;

function isEmailLike(s: string): boolean {
  const x = String(s || '').trim();
  if (!x) return false;
  if (x.length > 160) return false;
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x);
}

export default function DemoRequestForm({ lang = 'pt' }: { lang?: 'pt' | 'en' }) {
  const t = lang === 'en' ? {
    title: 'Request a technical demo', intro: 'Send your details and I will reply with a short technical call (30 min) to validate integration + public proofs.',
    name: 'Name', namePh: 'Your name', email: 'Email', company: 'Company', companyPh: 'Company',
    country: 'Country (optional)', volume: 'Monthly volume (optional)', message: 'Message (optional)',
    messagePh: 'Current provider, blockchains, reconciliation pain, etc.',
    sending: 'Sending…', send: 'Send', fill: 'Fill in name and company.', badEmail: 'Invalid email.', failed: 'Failed to send.', received: 'Received.'
  } : {
    title: 'Solicitar demo técnica', intro: 'Envie seus dados e eu retorno com uma call técnica curta (30 min) para validar integração + provas públicas.',
    name: 'Nome', namePh: 'Seu nome', email: 'Email', company: 'Empresa', companyPh: 'Empresa',
    country: 'País (opcional)', volume: 'Volume mensal (opcional)', message: 'Mensagem (opcional)',
    messagePh: 'Provider atual, blockchains, dores de reconciliação, etc.',
    sending: 'Enviando…', send: 'Enviar', fill: 'Preencha nome e empresa.', badEmail: 'Email inválido.', failed: 'Falha ao enviar.', received: 'Recebido.'
  };
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [country, setCountry] = useState('');
  const [monthlyVolume, setMonthlyVolume] = useState('');
  const [message, setMessage] = useState('');

  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const disabled = useMemo(() => {
    return busy || !name.trim() || !email.trim() || !company.trim();
  }, [busy, name, email, company]);

  async function submit() {
    const n = name.trim();
    const e = email.trim();
    const c = company.trim();

    setOk(null);
    setErr(null);

    if (!n || !c) {
      setErr(t.fill);
      return;
    }
    if (!isEmailLike(e)) {
      setErr(t.badEmail);
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/demo-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({
          name: n,
          email: e,
          company: c,
          country: country.trim() || undefined,
          monthlyVolume: monthlyVolume.trim() || undefined,
          message: message.trim() || undefined,
          source: 'demo_page'
        })
      });

      const json = (await res.json().catch(() => null)) as ApiRes | null;
      if (!res.ok || !json || json.ok !== true) {
        const msg = (json as any)?.message ? String((json as any).message) : `HTTP ${res.status}`;
        throw new Error(msg);
      }

      setOk(`${t.received} requestId=${json.requestId}`);
      setName('');
      setEmail('');
      setCompany('');
      setCountry('');
      setMonthlyVolume('');
      setMessage('');
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setErr(msg || t.failed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section style={{ marginTop: 16, padding: 16, border: '1px solid #ddd', borderRadius: 12 }}>
      <h2 style={{ marginTop: 0 }}>{t.title}</h2>
      <p style={{ marginTop: 8 }}>
        {t.intro}
      </p>

      <div style={{ display: 'grid', gap: 12, marginTop: 12 }}>
        <label>
          {t.name}
          <input
            style={{ display: 'block', width: '100%', marginTop: 6 }}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.namePh}
          />
        </label>

        <label>
          {t.email}
          <input
            style={{ display: 'block', width: '100%', marginTop: 6 }}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
          />
        </label>

        <label>
          {t.company}
          <input
            style={{ display: 'block', width: '100%', marginTop: 6 }}
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder={t.companyPh}
          />
        </label>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
          <label>
            {t.country}
            <input
              style={{ display: 'block', width: '100%', marginTop: 6 }}
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="US / BR / ..."
            />
          </label>

          <label>
            {t.volume}
            <input
              style={{ display: 'block', width: '100%', marginTop: 6 }}
              value={monthlyVolume}
              onChange={(e) => setMonthlyVolume(e.target.value)}
              placeholder="$10k, $1M, ..."
            />
          </label>
        </div>

        <label>
          {t.message}
          <textarea
            style={{ display: 'block', width: '100%', marginTop: 6, minHeight: 96 }}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={t.messagePh}
          />
        </label>

        <button onClick={submit} disabled={disabled} style={{ maxWidth: 240, padding: '10px 12px' }}>
          {busy ? t.sending : t.send}
        </button>

        {ok ? <div style={{ color: '#0a7a1f' }}>{ok}</div> : null}
        {err ? <div style={{ color: '#b00020' }}>{err}</div> : null}
      </div>
    </section>
  );
}
