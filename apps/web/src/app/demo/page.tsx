import DemoRequestForm from './DemoRequestForm';
import { LanguageToggle, SiteFooter } from '../_components/SiteChrome';
import { resolveLang } from '../../lib/i18n-server';

export default function DemoPage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const lang = resolveLang(searchParams, 'pt');
  const t = lang === 'en' ? {
    title: 'Verification Demo',
    intro: <>This page serves a video plus a <code>proof.json</code> link to test the browser extension.</>,
    badge: <>If the extension is active, you will see a badge in the corner of the screen. Click the badge to open <code>/verify</code> pre-filled.</>,
    embed: <>Universal embed (no platforms): add an element with <code>data-phoenix-zero-embed</code> and load the script.</>
  } : {
    title: 'Demo de Verificação',
    intro: <>Esta página serve um vídeo + um link de <code>proof.json</code> para testar a extensão do navegador.</>,
    badge: <>Se a extensão estiver ativa, você verá um badge no canto da tela. Clique no badge para abrir <code>/verify</code> pré-preenchido.</>,
    embed: <>Embed universal (sem plataformas): adicione um elemento com <code>data-phoenix-zero-embed</code> e carregue o script.</>
  };
  return (
    <main style={{ maxWidth: 920, margin: '0 auto', padding: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <h1>{t.title}</h1>
        <LanguageToggle lang={lang} path="/demo" />
      </div>

      <section style={{ marginTop: 16, padding: 16, border: '1px solid #ddd', borderRadius: 12 }}>
        <p>{t.intro}</p>
        <div style={{ display: 'grid', gap: 12 }}>
          <video controls style={{ width: '100%', borderRadius: 12, background: '#000' }} src="/demo/assets/v1/watermarked.mp4" />
          <div>
            <a href="/demo/assets/v1/proof.json">proof.json</a>
            <span>{' — '}</span>
            <a href="/demo/assets/v1/watermarked.mp4">watermarked.mp4</a>
          </div>
          <p style={{ marginTop: 8 }}>{t.badge}</p>
        </div>
      </section>

      <DemoRequestForm lang={lang} />

      <section style={{ marginTop: 16, padding: 16, border: '1px solid #ddd', borderRadius: 12 }}>
        <p>{t.embed}</p>
        <div data-phoenix-zero-embed data-video-url="/demo/assets/v1/watermarked.mp4" data-proof-url="/demo/assets/v1/proof.json" style={{ marginTop: 12 }} />
      </section>

      <SiteFooter lang={lang} />
      <script src="/phoenix-zero-embed.js" defer />
    </main>
  );
}
