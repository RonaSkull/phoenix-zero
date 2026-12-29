// Bilíngue do funil comercial: PT-BR é o padrão (ICP BR/LatAm),
// EN via ?lang=en (persistido em cookie pz_lang pelo middleware).
// Escopo: home, /pricing, /piloto-pqc, /demo, /verify, /termos,
// /privacidade e navegação/footer dessas páginas. Páginas internas/admin
// e verticais legadas continuam como estão (documentado no GTM).

export type Lang = 'pt' | 'en';

export const TERMS_VERSION = '2026-12-28-draft';

export function normalizeLang(value: unknown): Lang | null {
  const v = String(value ?? '').trim().toLowerCase();
  if (v === 'en' || v.startsWith('en-') || v.startsWith('en_')) return 'en';
  if (v === 'pt' || v.startsWith('pt-') || v.startsWith('pt_')) return 'pt';
  return null;
}

export function langFromSearchParams(
  sp: Record<string, string | string[] | undefined> | undefined,
  fallback: Lang = 'pt'
): Lang {
  const raw = sp?.lang;
  return normalizeLang(Array.isArray(raw) ? raw[0] : raw) ?? fallback;
}

export function htmlLang(lang: Lang): string {
  return lang === 'en' ? 'en' : 'pt-BR';
}

/** Acrescenta ?lang= preservando query existente; PT é o padrão sem parâmetro. */
export function withLang(path: string, lang: Lang): string {
  if (lang === 'pt') return path;
  const sep = path.includes('?') ? '&' : '?';
  return `${path}${sep}lang=en`;
}

export function alternatesFor(path: string) {
  const base = `https://phoenix-zero-web.onrender.com${path}`;
  return {
    canonical: base,
    languages: {
      'pt-BR': base,
      en: `${base}?lang=en`,
      'x-default': base
    }
  };
}
