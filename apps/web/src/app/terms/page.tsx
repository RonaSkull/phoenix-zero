import type { Metadata } from 'next';
import LegalPage from '../_components/LegalPage';
import { alternatesFor } from '../../lib/i18n';
import { resolveLang } from '../../lib/i18n-server';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Terms of Use — Phoenix Zero', description: 'Phoenix Zero terms of use and Post-Quantum Readiness Pilot terms (draft).', alternates: alternatesFor('/termos') };
export default async function Page({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  return <LegalPage kind="terms" lang={resolveLang(searchParams, 'en')} />;
}
