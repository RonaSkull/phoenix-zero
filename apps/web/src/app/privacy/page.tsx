import type { Metadata } from 'next';
import LegalPage from '../_components/LegalPage';
import { alternatesFor } from '../../lib/i18n';
import { resolveLang } from '../../lib/i18n-server';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Privacy Policy — Phoenix Zero', description: 'What data Phoenix Zero collects and why, under Brazil’s LGPD (draft).', alternates: alternatesFor('/privacidade') };
export default async function Page({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  return <LegalPage kind="privacy" lang={resolveLang(searchParams, 'en')} />;
}
