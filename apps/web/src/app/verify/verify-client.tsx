'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { LanguageToggle, SiteFooter } from '../_components/SiteChrome';

type JsonValue = null | boolean | number | string | JsonValue[] | { [k: string]: JsonValue };

export default function VerifyClient(props: { initialVideoUrl: string; initialProofUrl: string; initialPageUrl?: string; lang?: 'pt' | 'en' }) {
  const lang = props.lang ?? 'pt';
  const t = lang === 'en' ? {
    subtitle: 'Verification', back: 'Back', verifying: 'Verifying…', waiting: 'Waiting for verification…',
    autoHint: 'If this link came from an extension, verification runs automatically.',
    creator: 'Creator:', identity: 'Identity:', origin: 'Origin:', proofDate: 'Proof date:',
    verifiedCreator: 'Verified creator', unregisteredCreator: 'Unregistered creator', mismatchCreator: 'Creator does not match', unknown: 'Unknown',
    confirmed: 'Confirmed', notConfirmed: 'Not confirmed', openVideo: 'Open video', openProof: 'Open proof',
    verify: 'Verify', copyLink: 'Copy link', generating: 'Generating link…', waLink: 'Generate WhatsApp link (preview)',
    previewNote: 'Link with preview (zero action for the consumer in chat)',
    copyHint: 'Tip: if the button does not copy automatically, select the link above and copy it.',
    advanced: 'Advanced mode', advancedEdit: 'Advanced mode (edit links)', videoLink: 'Video link', proofLink: 'Proof link', shareLink: 'Shareable link',
    techDetails: 'Technical details',
    authentic: 'Authentic ✅', failed: 'Not verified / Failed',
    hintOk: 'Valid signature and binding to the video confirmed.', hintFail: 'Could not confirm authenticity with the provided proof.',
    hintVerified: 'Valid signature, binding to the video confirmed and creator verified.',
    authNoCreator: 'Authentic (creator not provided)', authUnverifiedCreator: 'Authentic (creator not verified)',
    hintNoCreator: 'Valid signature and binding to the video confirmed, but the creator was not provided in the proof.',
    hintUnregistered: 'Valid signature and binding to the video confirmed, but the creator is not registered.',
    suspect: 'Suspect (possible impersonator)', hintSuspect: 'The proof looks valid, but the creator does not match the registry.',
    verifyFailed: (st: number) => `Verification failed (HTTP ${st}).`,
    waLocalhost: 'WhatsApp cannot generate a preview for localhost/127.0.0.1 links. For the card, use a public/HTTPS URL (e.g. a tunnel) and set PHOENIX_ZERO_PUBLIC_BASE_URL.'
  } : {
    subtitle: 'Verificação', back: 'Voltar', verifying: 'Verificando…', waiting: 'Aguardando verificação…',
    autoHint: 'Se este link veio de uma extensão, a verificação roda automaticamente.',
    creator: 'Criador:', identity: 'Identidade:', origin: 'Origem:', proofDate: 'Data da prova:',
    verifiedCreator: 'Criador verificado', unregisteredCreator: 'Criador não registrado', mismatchCreator: 'Criador não confere', unknown: 'Desconhecido',
    confirmed: 'Confirmada', notConfirmed: 'Não confirmada', openVideo: 'Abrir vídeo', openProof: 'Abrir prova',
    verify: 'Verificar', copyLink: 'Copiar link', generating: 'Gerando link…', waLink: 'Gerar link WhatsApp (preview)',
    previewNote: 'Link com preview (zero ação para consumidor no chat)',
    copyHint: 'Dica: se o botão não copiar automaticamente, selecione o link acima e copie.',
    advanced: 'Modo avançado', advancedEdit: 'Modo avançado (editar links)', videoLink: 'Link do vídeo', proofLink: 'Link da prova', shareLink: 'Link compartilhável',
    techDetails: 'Detalhes técnicos',
    authentic: 'Autêntico ✅', failed: 'Não verificado / Falhou',
    hintOk: 'Assinatura válida e vínculo com o vídeo confirmado.', hintFail: 'Não foi possível confirmar autenticidade com a prova fornecida.',
    hintVerified: 'Assinatura válida, vínculo com o vídeo confirmado e criador verificado.',
    authNoCreator: 'Autêntico (criador não informado)', authUnverifiedCreator: 'Autêntico (criador não verificado)',
    hintNoCreator: 'Assinatura válida e vínculo com o vídeo confirmado, mas o criador não foi informado na prova.',
    hintUnregistered: 'Assinatura válida e vínculo com o vídeo confirmado, mas o criador não está registrado.',
    suspect: 'Suspeito (possível impostor)', hintSuspect: 'A prova parece válida, mas o criador não confere com o registro.',
    verifyFailed: (st: number) => `Falha na verificação (HTTP ${st}).`,
    waLocalhost: 'O WhatsApp não consegue gerar preview para links localhost/127.0.0.1. Para ver o card, use uma URL pública/HTTPS (ex: túnel) e configure PHOENIX_ZERO_PUBLIC_BASE_URL.'
  };
  const [videoUrl, setVideoUrl] = useState(props.initialVideoUrl);
  const [proofUrl, setProofUrl] = useState(props.initialProofUrl);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<JsonValue | null>(null);
  const shareInputRef = useRef<HTMLInputElement | null>(null);

  const [shareLinkBusy, setShareLinkBusy] = useState(false);
  const [shareLinkError, setShareLinkError] = useState<string | null>(null);
  const [zeroActionShareUrl, setZeroActionShareUrl] = useState('');
  const [zeroActionShareWarning, setZeroActionShareWarning] = useState<string | null>(null);

  const [autoTried, setAutoTried] = useState(false);

  const disabled = useMemo(() => busy || !videoUrl || !proofUrl, [busy, videoUrl, proofUrl]);

  const [shareUrl, setShareUrl] = useState('');
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const u = new URL('/verify', window.location.origin);
    if (videoUrl) u.searchParams.set('videoUrl', videoUrl);
    if (proofUrl) u.searchParams.set('proofUrl', proofUrl);
    if (lang === 'en') u.searchParams.set('lang', 'en');
    setShareUrl(u.toString());
  }, [videoUrl, proofUrl, lang]);

  const onVerify = useCallback(async () => {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/phoenix-zero/verify-by-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoUrl, proofUrl })
      });

      const json = (await res.json().catch(async () => {
        const txt = await res.text();
        throw new Error(txt || `HTTP ${res.status}`);
      })) as JsonValue;

      setResult(json);

      if (!res.ok) {
        throw new Error(t.verifyFailed(res.status));
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(msg);
    } finally {
      setBusy(false);
    }
  }, [proofUrl, videoUrl]);

  useEffect(() => {
    if (autoTried) return;
    if (!videoUrl || !proofUrl) return;
    setAutoTried(true);
    void onVerify();
  }, [autoTried, onVerify, proofUrl, videoUrl]);

  const ui = useMemo(() => {
    const obj = typeof result === 'object' && result !== null && !Array.isArray(result) ? (result as any) : null;
    const decision = typeof obj?.decision === 'string' ? obj.decision : '';
    const identityStatus = typeof obj?.identity?.status === 'string' ? obj.identity.status : '';
    const attOk = obj?.attestation?.ok === true;
    const attPresent = obj?.attestation?.present === true;

    const ok = decision === 'verified' || decision === 'verified_unregistered_creator' || obj?.ok === true;

    let title = ok ? t.authentic : t.failed;
    let bg = ok ? '#065f46' : '#7f1d1d';
    let hint = ok
      ? t.hintOk
      : t.hintFail;

    if (decision === 'verified') {
      title = t.authentic;
      bg = '#065f46';
      hint = t.hintVerified;
    } else if (decision === 'verified_unregistered_creator') {
      title = identityStatus === 'unknown' ? t.authNoCreator : t.authUnverifiedCreator;
      bg = '#92400e';
      hint =
        identityStatus === 'unknown'
          ? t.hintNoCreator
          : t.hintUnregistered;
    } else if (decision === 'suspected_impersonation') {
      title = t.suspect;
      bg = '#7f1d1d';
      hint = t.hintSuspect;
    } else if (decision === 'not_verified') {
      title = t.failed;
      bg = '#7f1d1d';
      hint = t.hintFail;
    }

    const creatorId =
      (typeof obj?.meta?.creatorId === 'string' ? obj.meta.creatorId : undefined) ??
      (typeof obj?.identity?.creatorId === 'string' ? obj.identity.creatorId : undefined);
    const createdAt = typeof obj?.meta?.createdAt === 'string' ? obj.meta.createdAt : undefined;

    return {
      ok,
      title,
      bg,
      hint,
      creatorId,
      createdAt,
      identityStatus: identityStatus || undefined,
      attOk,
      attPresent,
      obj
    };
  }, [result, lang]);

  const consumerMode = useMemo(() => !!(props.initialVideoUrl && props.initialProofUrl), [props.initialProofUrl, props.initialVideoUrl]);

  const [canCopy, setCanCopy] = useState(false);
  useEffect(() => {
    setCanCopy(typeof navigator !== 'undefined' && !!navigator.clipboard);
  }, []);

  const onCopy = useCallback(async () => {
    if (!shareUrl) return;
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(shareUrl);
      return;
    }

    const el = shareInputRef.current;
    if (el) {
      el.focus();
      el.select();
    }
  }, [shareUrl]);

  const onCreateZeroActionLink = useCallback(async () => {
    if (!videoUrl || !proofUrl) return;
    setShareLinkBusy(true);
    setShareLinkError(null);
    setZeroActionShareWarning(null);
    try {
      const res = await fetch('/api/share-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoUrl, proofUrl })
      });
      const json = (await res.json().catch(() => null)) as any;
      const url = typeof json?.shareUrl === 'string' ? json.shareUrl : '';
      if (!res.ok || !url) {
        throw new Error(typeof json?.reason === 'string' ? json.reason : `HTTP ${res.status}`);
      }
      setZeroActionShareUrl(url);

      try {
        const host = new URL(url).hostname;
        if (host === 'localhost' || host === '127.0.0.1') {
          setZeroActionShareWarning(
            t.waLocalhost
          );
        }
      } catch {
      }

      if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setShareLinkError(msg);
    } finally {
      setShareLinkBusy(false);
    }
  }, [proofUrl, videoUrl]);

  return (
    <main className="pz-shell">
      <div className="pz-grid" />
      <div className="pz-glow" />

      <div className="pz-container">
        <div>
          <div className="pz-topline">
            <div className="pz-kicker">Phoenix ZerØ</div>
            <div className="pz-rule" />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}><div className="pz-subtitle">{t.subtitle}</div><LanguageToggle lang={lang} path="/verify" /></div>
        </div>

        <section
          className="pz-card"
          style={{
            flex: 1,
            minHeight: 0,
            overflow: 'auto'
          }}
        >
          <div style={{ display: 'grid', gap: 12 }}>
            <div style={{ display: 'grid', gap: 10 }}>
            {props.initialPageUrl ? (
              <div>
                <a className="pz-back" href={props.initialPageUrl}>
                  {t.back}
                </a>
              </div>
            ) : null}

            <div
              className="pz-card--subtle"
              style={{
                background: result ? ui.bg : '#111827',
                color: '#fff',
                minHeight: 64
              }}
            >
              <div style={{ fontSize: 18, fontWeight: 700 }}>
                {busy ? t.verifying : result ? ui.title : t.waiting}
              </div>
              <div style={{ marginTop: 6, opacity: 0.95 }}>
                {error ? error : result ? ui.hint : t.autoHint}
              </div>
            </div>

            {result ? (
              <div style={{ display: 'grid', gap: 6 }}>
                {ui.creatorId ? <div><strong>{t.creator}</strong> {ui.creatorId}</div> : null}
                {ui.identityStatus ? (
                  <div>
                    <strong>{t.identity}</strong>{' '}
                    {ui.identityStatus === 'match'
                      ? t.verifiedCreator
                      : ui.identityStatus === 'unregistered'
                        ? t.unregisteredCreator
                        : ui.identityStatus === 'mismatch'
                          ? t.mismatchCreator
                          : t.unknown}
                  </div>
                ) : null}
                {ui.attPresent ? (
                  <div>
                    <strong>{t.origin}</strong>{' '}
                    {ui.attOk ? t.confirmed : t.notConfirmed}
                  </div>
                ) : null}
                {ui.createdAt ? <div><strong>{t.proofDate}</strong> {ui.createdAt}</div> : null}
                <div style={{ display: 'grid', gap: 6 }}>
                  <div>
                    <a className="pz-link" href={videoUrl || undefined} target="_blank" rel="noreferrer">
                      {t.openVideo}
                    </a>
                    <span>{' — '}</span>
                    <a className="pz-link" href={proofUrl || undefined} target="_blank" rel="noreferrer">
                      {t.openProof}
                    </a>
                  </div>
                </div>
              </div>
            ) : null}

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button onClick={onVerify} disabled={disabled} className="pz-btn pz-btn-primary" style={{ maxWidth: 260 }}>
                {busy ? t.verifying : t.verify}
              </button>
              <button onClick={onCopy} disabled={!shareUrl} className="pz-btn" style={{ maxWidth: 260 }}>
                {t.copyLink}
              </button>
              <button
                onClick={onCreateZeroActionLink}
                disabled={shareLinkBusy || !videoUrl || !proofUrl}
                className="pz-btn"
                style={{ maxWidth: 260 }}
              >
                {shareLinkBusy ? t.generating : t.waLink}
              </button>
            </div>

            {shareLinkError ? <pre style={{ whiteSpace: 'pre-wrap', color: '#b00020' }}>{shareLinkError}</pre> : null}

            {zeroActionShareUrl ? (
              <div style={{ marginTop: 10 }}>
                <div style={{ fontSize: 12, color: '#6b7280' }}>{t.previewNote}</div>
                <input
                  className="pz-input"
                  style={{ display: 'block', marginTop: 6 }}
                  readOnly
                  value={zeroActionShareUrl}
                />
                {zeroActionShareWarning ? <div style={{ marginTop: 8, fontSize: 12, color: '#92400e' }}>{zeroActionShareWarning}</div> : null}
              </div>
            ) : null}
            </div>

            <details open={!consumerMode}>
              <summary style={{ cursor: 'pointer' }}>{consumerMode ? t.advanced : t.advancedEdit}</summary>
              <div style={{ marginTop: 12, display: 'grid', gap: 12 }}>
                <label>
                  {t.videoLink}
                  <input
                    className="pz-input"
                    style={{ display: 'block', marginTop: 6 }}
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="https://.../video.mp4"
                  />
                </label>
                <label>
                  {t.proofLink}
                  <input
                    className="pz-input"
                    style={{ display: 'block', marginTop: 6 }}
                    value={proofUrl}
                    onChange={(e) => setProofUrl(e.target.value)}
                    placeholder="https://.../proof.json"
                  />
                </label>
                <label>
                  {t.shareLink}
                  <input
                    className="pz-input"
                    style={{ display: 'block', marginTop: 6 }}
                    readOnly
                    ref={shareInputRef}
                    value={shareUrl}
                  />
                </label>
                {!canCopy ? <div style={{ fontSize: 12, color: '#6b7280' }}>{t.copyHint}</div> : null}
              </div>
            </details>

            {result ? (
              <details>
                <summary style={{ cursor: 'pointer' }}>{t.techDetails}</summary>
                <pre style={{ whiteSpace: 'pre-wrap', background: '#f6f6f6', padding: 12, borderRadius: 8, marginTop: 10 }}>
                  {JSON.stringify(result, null, 2)}
                </pre>
              </details>
            ) : null}
          </div>
          <SiteFooter lang={lang} />
        </section>
      </div>
    </main>
  );
}
