import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import type { EditorState } from '../server/state.ts';
import { App } from './App.tsx';
import { createDemoApi } from './demoApi.ts';
import { createStore, type Api } from './store.ts';
import './styles.css';

async function request(url: string, init?: RequestInit): Promise<EditorState> {
  const response = await fetch(url, init);
  const body = await response.json();
  if (!response.ok) throw new Error(body.error);
  return body;
}

const post = (url: string, body: unknown) => request(url, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
  keepalive: true,
});

/** Reads and writes the files in `src/`, through the development server. */
const fileApi: Api = {
  load: () => request('/api/state'),
  edit: (edit) => post('/api/edit', edit),
  create: (theme) => post('/api/create', theme),
  delete: (theme) => post('/api/delete', theme),
};

const isDemo = import.meta.env.PROD;
const store = createStore(isDemo ? createDemoApi(async () => (await import('virtual:theme-state')).default) : fileApi);

void store.refresh();
import.meta.hot?.on('themes:changed', () => void store.refresh());
window.addEventListener('pagehide', store.flush);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App store={store} isDemo={isDemo} />
  </StrictMode>,
);
