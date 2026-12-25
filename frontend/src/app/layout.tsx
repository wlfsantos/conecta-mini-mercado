import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/700.css';
import { Container } from '@mui/material';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';
import type { Metadata } from 'next';
import { Header } from '@/components/Header';
import { Providers } from '@/components/Providers';

export const metadata: Metadata = {
  title: 'Conecta Mini Mercado',
  description: 'Mini mercado online de alimentos: mercearia, hortifrúti, laticínios, bebidas e padaria',
  icons: { icon: '/favicon.svg' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        {/* Faz o CSS do MUI (Emotion) funcionar com a renderização do Next.js */}
        <AppRouterCacheProvider>
          <Providers>
            <Header />
            <Container maxWidth="lg" sx={{ py: 4 }}>
              {children}
            </Container>
          </Providers>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
