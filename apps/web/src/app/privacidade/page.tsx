import type { Metadata } from 'next';
import LegalPage from '../_components/LegalPage';
import { alternatesFor } from '../../lib/i18n';
import { resolveLang } from '../../lib/i18n-server';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Política de Privacidade — Phoenix Zero', description: 'Quais dados o Phoenix Zero coleta e para quê, nos termos da LGPD (rascunho).', alternates: alternatesFor('/privacidade') };
export default async function Page({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  return <LegalPage kind="privacy" lang={resolveLang(searchParams, 'pt')} />;
}
