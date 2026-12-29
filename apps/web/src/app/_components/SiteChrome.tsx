import Link from 'next/link';

import { withLang, type Lang } from '../../lib/i18n';

export function LanguageToggle({ lang, path }: { lang: Lang; path: string }) {
  const base = path.split('?')[0] || '/';
  const style = (active: boolean): React.CSSProperties => ({
    textDecoration: 'none',
    fontWeight: active ? 900 : 600,
    opacity: active ? 1 : 0.65,
    padding: '4px 8px',
    borderRadius: 999,
    border: '1px solid rgba(255,255,255,0.18)'
  });
  return (
    <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }} aria-label={lang === 'en' ? 'Language' : 'Idioma'}>
      <Link href={base} style={style(lang === 'pt')} hrefLang="pt-BR">
        PT
      </Link>
      <Link href={`${base}?lang=en`} style={style(lang === 'en')} hrefLang="en">
        EN
      </Link>
    </span>
  );
}

export function SiteFooter({ lang }: { lang: Lang }) {
  const t =
    lang === 'en'
      ? { terms: 'Terms of Use', privacy: 'Privacy', pricing: 'Pricing', pilot: 'PQC Pilot', demo: 'Demo', note: 'Phoenix Zero — verifiable proofs. Legal pages are drafts pending owner/legal review.' }
      : { terms: 'Termos de Uso', privacy: 'Privacidade', pricing: 'Preços', pilot: 'Piloto PQC', demo: 'Demo', note: 'Phoenix Zero — provas verificáveis. Páginas jurídicas em rascunho, pendentes de revisão do responsável/advogado.' };
  return (
    <footer
      style={{
        marginTop: 28,
        paddingTop: 16,
        borderTop: '1px solid rgba(255,255,255,0.10)',
        display: 'grid',
        gap: 8,
        fontSize: 13,
        opacity: 0.85,
        lineHeight: 1.6
      }}
    >
      <nav style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
        <Link href={withLang(lang === 'en' ? '/terms' : '/termos', lang)}>{t.terms}</Link>
        <Link href={withLang(lang === 'en' ? '/privacy' : '/privacidade', lang)}>{t.privacy}</Link>
        <Link href={withLang('/piloto-pqc', lang)}>{t.pilot}</Link>
        <Link href={withLang('/pricing', lang)}>{t.pricing}</Link>
        <Link href={withLang('/demo', lang)}>{t.demo}</Link>
      </nav>
      <div>{t.note}</div>
    </footer>
  );
}
