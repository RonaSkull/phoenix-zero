import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';

import './globals.css';
import { requestHtmlLang } from '../lib/i18n-server';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  metadataBase: new URL('https://phoenix-zero-web.onrender.com'),
  title: 'Phoenix ZerØ — Execução Verificável e Proveniência de Mídia para Agentes de IA',
  description:
    'Camada de execução para agentes autônomos: pay-per-execution com prova pública verificável por transação, ancoragem pós-quântica e proveniência de mídia resistente a deepfake. Para bancos, exchanges, gaming e marketplaces de IA.',
  applicationName: 'Phoenix ZerØ',
  authors: [{ name: 'Phoenix ZerØ', url: 'https://phoenix-zero-web.onrender.com' }],
  creator: 'Phoenix ZerØ',
  publisher: 'Phoenix ZerØ',
  robots: { index: true, follow: true },
  openGraph: {
    type: 'website',
    siteName: 'Phoenix ZerØ',
    title: 'Phoenix ZerØ — Verifiable Execution & Media Provenance for AI Agents',
    description:
      'Pay-per-execution with a public, verifiable proof per transaction, post-quantum anchored, plus deepfake-resistant media provenance.',
    url: 'https://phoenix-zero-web.onrender.com',
    locale: 'pt_BR'
  },
  twitter: {
    card: 'summary',
    title: 'Phoenix ZerØ — Verifiable Execution & Media Provenance for AI Agents',
    description:
      'Pay-per-execution with a public, verifiable proof per transaction, post-quantum anchored, plus deepfake-resistant media provenance.'
  },
  alternates: {
    canonical: 'https://phoenix-zero-web.onrender.com',
    languages: {
      'pt-BR': 'https://phoenix-zero-web.onrender.com',
      en: 'https://phoenix-zero-web.onrender.com?lang=en',
      'x-default': 'https://phoenix-zero-web.onrender.com'
    }
  }
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang={requestHtmlLang()}>
      <body className={inter.className} style={{ margin: 0, padding: 0 }}>
        {children}
      </body>
    </html>
  );
}
