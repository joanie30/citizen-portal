// app/layout.tsx
import type { Metadata } from 'next';
import './globals.css';
import TermsGate from '@/components/TermsGate';
import I18nProvider from '@/components/I18nProvider';

export const metadata: Metadata = { title: 'Citizen Status Portal (Demo)', description: 'Fictional demonstration portal' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#07080f] font-sans text-slate-200 antialiased">
        <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
          <div className="absolute -left-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-violet-600/25 blur-[120px]" />
          <div className="absolute -right-24 top-1/3 h-[26rem] w-[26rem] rounded-full bg-cyan-500/20 blur-[120px]" />
          <div className="absolute bottom-0 left-1/3 h-[22rem] w-[22rem] rounded-full bg-fuchsia-600/15 blur-[120px]" />
        </div>
        <I18nProvider>
          <TermsGate>{children}</TermsGate>
        </I18nProvider>
      </body>
    </html>
  );
}
