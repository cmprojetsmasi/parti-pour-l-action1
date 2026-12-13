import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Parti pour l’Action (P.A) | RDC',
  description: 'La plateforme officielle du Parti pour l’Action en République démocratique du Congo.',
  applicationName: 'Parti pour l’Action',
  manifest: '/manifest.json',
};
export const viewport: Viewport = { themeColor: '#101D3B', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body>{children}</body></html>;
}
