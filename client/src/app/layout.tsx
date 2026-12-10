import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'PULSEFIRE | Tactical Operations',
  description: 'Tactical multiplayer FPS. Plant the charge, hold the sites, and run operators across Deadlock, Monsoon, and Dustline.',
  keywords: ['FPS', 'multiplayer', 'browser game', 'Three.js', 'Colyseus', 'WebGL', 'arcade shooter'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark h-full">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Orbitron:wght@600;800;900&family=Rajdhani:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="h-full bg-arcade-darkest text-slate-100 antialiased selection:bg-arcade-cyan selection:text-arcade-darkest overflow-hidden">
        {children}
      </body>
    </html>
  );
}
