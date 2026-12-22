import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import type { EditorState } from '../server/state.ts';
import { App } from './App.tsx';
import { createStore } from './store.ts';
import './styles.css';

async function request(url: string, init?: RequestInit): Promise<EditorState> {
  const response = await fetch(url, init);
  const body = await response.json();
  if (!response.ok) throw new Error(body.error);
  return body;
}

const store = createStore({
  load: () => request('/api/state'),
  edit: (edit) => request('/api/edit', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(edit),
    keepalive: true,
  }),
});

void store.refresh();
import.meta.hot?.on('themes:changed', () => void store.refresh());
window.addEventListener('pagehide', store.flush);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App store={store} />
  </StrictMode>,
);
