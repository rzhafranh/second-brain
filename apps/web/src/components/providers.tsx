'use client';
import { useState } from 'react';
import { ThemeProvider } from 'next-themes';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient());
  return <ThemeProvider attribute="data-theme" defaultTheme="system" enableSystem><QueryClientProvider client={client}>{children}</QueryClientProvider></ThemeProvider>;
}
