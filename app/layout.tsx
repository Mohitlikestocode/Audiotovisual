import type { Metadata } from 'next';
import { Inter, Space_Grotesk } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-space' });

export const metadata: Metadata = {
  title: 'VoiceVista — Transform Audio into Visual Masterpieces',
  description: 'Create stunning videos from your audio with beautiful templates and custom branding. Free, privacy-focused, browser-based.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} ${spaceGrotesk.variable} font-sans bg-black text-white antialiased selection:bg-purple-500/30 selection:text-white`}>
        {children}
      </body>
    </html>
  );
}
