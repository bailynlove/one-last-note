import { Theme } from '@astryxdesign/core/theme';
import type { Metadata } from 'next';
import { defaultThemeSlug, themes } from '../../../../astryx-themes';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'One Last Note',
  description: 'A quiet workspace for notes, sources, and shared understanding.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <Theme theme={themes[defaultThemeSlug]}>{children}</Theme>
      </body>
    </html>
  );
}
