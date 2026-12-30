import './app/zod-setup';
import '@fontsource-variable/alegreya/index.css';
import '@fontsource/alegreya-sans/400.css';
import '@fontsource/alegreya-sans/500.css';
import '@fontsource/alegreya-sans/700.css';
import './app/styles.css';
import './app/screens.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { ApiError } from './app/api';
import { router } from './app/routes';
import { loadTexts } from './app/texts';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60_000,
      // Só vale repetir quando a rede ou o servidor falhou; um 404 continua 404.
      retry: (count, error) => count < 2 && !(error instanceof ApiError),
    },
  },
});

await loadTexts(queryClient);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
