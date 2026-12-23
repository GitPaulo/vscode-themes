import { useId, useRef, useState, type FormEvent } from 'react';
import type { Theme } from '../server/state.ts';
import { deletionBlocker, nameTheme, PREFIX } from '../server/themeRules.ts';
import { Icon, Select } from './controls.tsx';
import { Modal } from './Modal.tsx';
import type { Store } from './store.ts';

interface Props {
  store: Store;
  themes: Theme[];
  onClose: () => void;
}

/** Runs one request at a time and keeps its error, so that the dialog can stay open to show it. */
function useRequest() {
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run(request: () => Promise<string | null>, onSuccess: () => void) {
    if (isBusy) return;
    setIsBusy(true);
    const problem = await request();
    setIsBusy(false);
    setError(problem);
    if (problem === null) onSuccess();
  }
  return { isBusy, error, setError, run };
}

export function CreateTheme({ store, themes, onClose, onCreated }: Props & { onCreated: (theme: Pick<Theme, 'name' | 'label'>) => void }) {
  const [name, setName] = useState('');
  const [from, setFrom] = useState((themes.find((t) => t.name === 'default') ?? themes[0]).name);
  const { isBusy, error, setError, run } = useRequest();
  const input = useRef<HTMLInputElement>(null);
  const id = useId();

  function submit(event: FormEvent) {
    event.preventDefault();
    const named = nameTheme(name, themes);
    if ('error' in named) {
      setError(named.error);
      input.current?.focus();
      return;
    }
    void run(() => store.createTheme({ name, from }), () => onCreated(named));
  }

  return (
    <Modal title="New theme" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="form-field">
          <label htmlFor={`${id}-name`}>Name</label>
          <div className="prefixed">
            <span id={`${id}-prefix`}>{PREFIX}</span>
            <input
              ref={input}
              id={`${id}-name`}
              value={name}
              onChange={(e) => { setName(e.target.value); setError(null); }}
              autoComplete="off"
              spellCheck={false}
              required
              aria-invalid={error !== null}
              aria-describedby={`${id}-prefix ${id}-error`}
            />
          </div>
          <p id={`${id}-error`} role="alert" className="error-text">{error}</p>
        </div>
        <div className="form-field">
          <label htmlFor={`${id}-from`}>Start from</label>
          <Select id={`${id}-from`} value={from} onChange={(e) => { setFrom(e.target.value); setError(null); }} aria-describedby={`${id}-hint`}>
            {themes.map((t) => <option key={t.name} value={t.name}>{t.label}</option>)}
          </Select>
          <p id={`${id}-hint`} className="muted"><small>Syntax colors are copied. UI colors stay shared by all themes, except the ones this theme overrides.</small></p>
        </div>
        <div className="modal-actions">
          <button type="button" onClick={onClose}>Cancel</button>
          <button className="primary" aria-disabled={isBusy}><Icon name="add" /> Create theme</button>
        </div>
      </form>
    </Modal>
  );
}

export function DeleteTheme({ store, themes, theme, isDemo, onClose, onDeleted }: Props & { theme: Theme; isDemo: boolean; onDeleted: () => void }) {
  const { isBusy, error, run } = useRequest();
  const blocker = deletionBlocker(theme.name, themes);

  if (blocker) {
    return (
      <Modal title={`${theme.label} can’t be deleted`} isAlert onClose={onClose}>
        <p>{blocker}</p>
        <div className="modal-actions"><button onClick={onClose}>Close</button></div>
      </Modal>
    );
  }
  return (
    <Modal title={`Delete ${theme.label}?`} isAlert onClose={onClose}>
      {isDemo
        ? <p>It comes back when you reload the page.</p>
        : <p>This deletes <code>src/{theme.name}/</code> and removes the theme from <code>package.json</code>. Undo can’t bring it back, and changes that aren’t in Git are lost.</p>}
      <p role="alert" className="error-text">{error}</p>
      <div className="modal-actions">
        {/* First, so that it gets focus and Enter does not delete anything by accident. */}
        <button onClick={onClose}>Cancel</button>
        <button className="danger" aria-disabled={isBusy} onClick={() => void run(() => store.deleteTheme(theme.name), onDeleted)}><Icon name="trash" /> Delete theme</button>
      </div>
    </Modal>
  );
}
