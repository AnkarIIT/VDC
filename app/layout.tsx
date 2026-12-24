import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ScrollToTop } from '@/components/ScrollToTop';
import { AuthProvider } from '@/context/AuthContext';
import './globals.css';

export const metadata: Metadata = {
  title: 'Vasudev Developer Community',
  description:
    'Vasudev Developer Community (VDC) — an initiative by Vasudev AI. From Ideas to Innovation.',
  openGraph: {
    title: 'Vasudev Developer Community',
    description:
      'Building India’s developer ecosystem toward Building AI for Bharat 2027.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@500;600;700&family=DM+Sans:wght@400;500;600;700&family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,600;1,9..144,400&family=IBM+Plex+Mono:wght@400;500&family=Outfit:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#0F0F0E] text-[#F4F3EF] antialiased selection:bg-[#2C8B8E]/35 selection:text-white">
        <AuthProvider>
          <ScrollToTop />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
