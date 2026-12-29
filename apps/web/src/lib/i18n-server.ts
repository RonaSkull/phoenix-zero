import { cookies, headers } from 'next/headers';

import { normalizeLang, type Lang } from './i18n';

/** ?lang= vence; depois cookie pz_lang; depois o padrão da página (PT no funil). */
export function resolveLang(
  sp: Record<string, string | string[] | undefined> | undefined,
  fallback: Lang = 'pt'
): Lang {
  const raw = sp?.lang;
  const fromQuery = normalizeLang(Array.isArray(raw) ? raw[0] : raw);
  if (fromQuery) return fromQuery;
  try {
    const fromCookie = normalizeLang(cookies().get('pz_lang')?.value);
    if (fromCookie) return fromCookie;
  } catch {
    // fora de request scope
  }
  return fallback;
}

export function requestHtmlLang(): string {
  try {
    const h = headers();
    const fromHeader = String(h.get('x-pz-html-lang') || '').trim();
    if (fromHeader) return fromHeader;
    const lang = normalizeLang(cookies().get('pz_lang')?.value) ?? 'pt';
    return lang === 'en' ? 'en' : 'pt-BR';
  } catch {
    return 'pt-BR';
  }
}
