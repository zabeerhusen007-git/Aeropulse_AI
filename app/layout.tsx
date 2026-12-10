import './globals.css';
import type { Metadata } from 'next';
import { ThemeProvider } from '../lib/theme-context';

export const metadata: Metadata = {
  title: 'INVISIBLE DRAG | Wind Intelligence Platform',
  description: 'See the invisible. Recover the power. Advanced turbine intelligence, aerodynamic yaw diagnostics, and precision energy recovery.',
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark scroll-smooth" data-theme="kinetic">
      <head>
        <meta name="theme-color" content="#08090C" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="bg-[#08090C] text-[#E2E8F0] antialiased selection:bg-amber-400 selection:text-black">
        <ThemeProvider>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
