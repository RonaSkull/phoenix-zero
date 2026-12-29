'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

type Status =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ok'; status: string; amountCents: number; currency: string; provider: string; checkoutUrl?: string; instructions?: string };

function StatusInner() {
  const params = useSearchParams();
  const paymentId = params.get('paymentId') || '';
  const [state, setState] = useState<Status>({ kind: 'loading' });

  useEffect(() => {
    if (!paymentId) {
      setState({ kind: 'error', message: 'Link sem paymentId. Volte à página do piloto para iniciar o checkout.' });
      return;
    }
    let cancelled = false;
    fetch(`/api/pilot-pqc/status?paymentId=${encodeURIComponent(paymentId)}`)
      .then(async (res) => {
        const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
        if (cancelled) return;
        if (res.ok && data?.ok) {
          setState({
            kind: 'ok',
            status: String(data.status || ''),
            amountCents: Number(data.amountCents || 0),
            currency: String(data.currency || 'USD'),
            provider: String(data.provider || ''),
            checkoutUrl: typeof data.checkoutUrl === 'string' ? data.checkoutUrl : undefined,
            instructions: typeof data.instructions === 'string' ? data.instructions : undefined
          });
        } else {
          setState({ kind: 'error', message: 'Pagamento não encontrado para este link.' });
        }
      })
      .catch(() => {
        if (!cancelled) setState({ kind: 'error', message: 'Falha de rede ao consultar o status.' });
      });
    return () => {
      cancelled = true;
    };
  }, [paymentId]);

  return (
    <div style={{ display: 'grid', gap: 10, lineHeight: 1.6 }}>
      <h1 style={{ margin: 0, fontSize: 28 }}>Status do piloto PQC</h1>
      {state.kind === 'loading' ? <p style={{ margin: 0 }}>Consultando…</p> : null}
      {state.kind === 'error' ? <p style={{ margin: 0, color: '#fca5a5' }}>{state.message}</p> : null}
      {state.kind === 'ok' ? (
        <>
          <p style={{ margin: 0 }}>
            Status: <strong>{state.status}</strong> · Valor: <strong>{state.currency} {(state.amountCents / 100).toLocaleString('en-US')}</strong> ·
            Provedor: {state.provider}
          </p>
          {state.status === 'paid' ? (
            <p style={{ margin: 0 }}>Pagamento confirmado. Entraremos em contato pelo e-mail informado para agendar o início do piloto.</p>
          ) : (
            <p style={{ margin: 0 }}>{state.instructions || 'Aguardando confirmação do pagamento.'}</p>
          )}
          {state.checkoutUrl && state.status !== 'paid' ? <a href={state.checkoutUrl}>Ir para o pagamento</a> : null}
        </>
      ) : null}
      <p style={{ margin: 0 }}>
        <Link href="/piloto-pqc">Voltar à página do piloto</Link>
      </p>
    </div>
  );
}

export default function PilotoPqcSucessoPage() {
  return (
    <main className="pz-shell pz-shell--mono">
      <div className="pz-grid" />
      <div className="pz-glow" />
      <div className="pz-container">
        <section className="pz-card-flat" style={{ maxWidth: 760, width: '100%', margin: '14px auto 0 auto' }}>
          <Suspense fallback={<p>Carregando…</p>}>
            <StatusInner />
          </Suspense>
        </section>
      </div>
    </main>
  );
}
