import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { createContext, useContext, useState, type ReactNode } from 'react';

import { apiClient as defaultApiClient, type ApiClient } from '../lib/api-client.js';
import { createAppQueryClient } from '../lib/query-client.js';

const ApiClientContext = createContext<ApiClient>(defaultApiClient);

export interface AppProvidersProps {
  children: ReactNode;
  apiClient?: ApiClient;
  queryClient?: QueryClient;
}

export function AppProviders({ children, apiClient, queryClient }: AppProvidersProps) {
  const [internalQueryClient] = useState<QueryClient>(() => queryClient ?? createAppQueryClient());

  return (
    <ApiClientContext.Provider value={apiClient ?? defaultApiClient}>
      <QueryClientProvider client={internalQueryClient}>{children}</QueryClientProvider>
    </ApiClientContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useApiClient(): ApiClient {
  return useContext(ApiClientContext);
}
