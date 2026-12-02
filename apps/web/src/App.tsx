import { BrowserRouter } from 'react-router-dom';

import { AppProviders, type AppProvidersProps } from './app/providers.js';
import { AppRoutes } from './app/router.js';

export type AppProps = Omit<AppProvidersProps, 'children'>;

export function App(props: AppProps) {
  return (
    <AppProviders {...props}>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppProviders>
  );
}
