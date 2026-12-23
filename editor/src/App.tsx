import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent } from 'react';
import type { Entry, Theme } from '../server/state.ts';
import { sameTarget } from '../server/target.ts';
import { CodePreview } from './CodePreview.tsx';
import { ColorEditor } from './ColorEditor.tsx';
import { ColorList } from './ColorList.tsx';
import { cssVariable, findEntry, tokenChoices } from './colors.ts';
import { Icon, Select } from './controls.tsx';
import { History } from './History.tsx';
import { highlight, languageOf, markerRules, type Token } from './highlight.ts';
import { anchorOf, placeBelow, type Box } from './placement.ts';
import { Popover } from './Popover.tsx';
import type { Snapshot, Store } from './store.ts';
import { CreateTheme, DeleteTheme } from './ThemeDialogs.tsx';
import { Locate, Tooltip } from './Tooltip.tsx';
import { WorkbenchPreview } from './WorkbenchPreview.tsx';

interface Selection {
  /** The clicked token, whose choices depend on the theme. Empty for anything else. */
  scopes: string[];
  /** Entries used by the clicked element, if it is not a token. */
  ids: string[];
  /** The clicked row of the color list, if it is that. */
  row?: Entry;
  /** The choice that was picked in the color editor. Until then, it shows the one that applies. */
  chosen?: Entry;
  anchor: Box;
}

interface Props {
  store: Store;
  /** Whether this is the published site, which cannot save. */
  isDemo: boolean;
}

export function App({ store, isDemo }: Props) {
  const { state, draft, error, history, position } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const [themeName, setThemeName] = useState('default');
  const [sampleName, setSampleName] = useState('go.go');
  const [selection, setSelection] = useState<Selection | null>(null);
  /** Where the history is open. Never at the same time as the color editor. */
  const [historyAnchor, setHistoryAnchor] = useState<Box | null>(null);
  const [dialog, setDialog] = useState<{ kind: 'create' } | { kind: 'delete'; theme: Theme } | null>(null);
  /** Says what a dialog did, until the next change. */
  const [notice, setNotice] = useState<{ text: string; history: Snapshot['history'] } | null>(null);
  const [isPreviewed, setIsPreviewed] = useState(true);
  const main = useRef<HTMLElement>(null);
  const preview = useRef<HTMLElement>(null);
  /** Gets focus back when the color editor or history closes. */
  const trigger = useRef<HTMLElement>(null);

  const theme = state?.themes.find((t) => t.name === themeName) ?? state?.themes[0];
  const sample = state?.samples.find((s) => s.name === sampleName) ?? state?.samples[0];
  const markers = useMemo(() => theme && markerRules(theme.tokenColors), [theme]);
  const lines = useHighlighted(sample?.name, sample?.code, markers);
  const { choices, applied } = useMemo<{ choices: Entry[]; applied: number }>(() => {
    if (!theme || !selection) return { choices: [], applied: 0 };
    if (selection.scopes.length) return tokenChoices(theme, selection.scopes);
    if (selection.row) return { choices: [findEntry(theme.entries, selection.row) ?? []].flat(), applied: 0 };
    return { choices: selection.ids.flatMap((id) => theme.entries.find((e) => e.id === id) ?? []), applied: 0 };
  }, [theme, selection]);
  const active = (selection?.chosen && findEntry(choices, selection.chosen)) ?? choices[applied];

  useUndoShortcuts(store);

  useEffect(() => {
    // Whatever was clicked in the code is visible, even if its new color is still being applied.
    if (!active || selection?.scopes.length) {
      setIsPreviewed(true);
      return;
    }
    const users = preview.current?.querySelectorAll(`[data-ids~="${CSS.escape(active.id)}"]`) ?? [];
    setIsPreviewed([...users].some((element) => element.checkVisibility()));
  }, [active, selection, lines]);

  const close = useCallback((reason: 'escape' | 'outside') => {
    setSelection(null);
    setHistoryAnchor(null);
    if (reason === 'escape') trigger.current?.focus({ preventScroll: true });
  }, []);

  if (!state) return <p className="message">{error ?? 'Loading…'}</p>;

  const colorOf = (entry: Entry) => (draft && sameTarget(draft.target, entry) ? draft.value : entry.value);
  const variables = Object.fromEntries(theme?.entries.map((e) => [cssVariable(e.id), colorOf(e)]) ?? []) as CSSProperties;

  function switchTheme(name: string) {
    setThemeName(name);
    // Tokens and UI colors mean the same in every theme; syntax rules do not.
    if (selection?.row?.rule !== undefined) setSelection(null);
  }

  function openDialog(next: NonNullable<typeof dialog>) {
    close('outside');
    setDialog(next);
  }

  function finishDialog(name: string, text: string) {
    setDialog(null);
    switchTheme(name);
    setNotice({ text, history: store.getSnapshot().history });
  }

  function switchSample(name: string) {
    setSampleName(name);
    // The clicked token is no longer there.
    if (selection?.scopes.length) close('outside');
  }

  function selectElement(target: Element, point?: { clientX: number; clientY: number }) {
    const element = target.closest<HTMLElement>('[data-ids]');
    if (!theme || !element) return;
    const scopes = element.dataset.scopes?.split(' ') ?? [];
    trigger.current = element;
    setHistoryAnchor(null);
    setSelection({ scopes, ids: element.dataset.ids?.split(' ') ?? [], anchor: anchorOf(element, point) });
  }

  function selectEntry(entry: Entry, row: HTMLElement) {
    trigger.current = row;
    setHistoryAnchor(null);
    setSelection({ scopes: [], ids: [], row: entry, anchor: row.getBoundingClientRect() });
  }

  function toggleHistory(button: HTMLElement) {
    trigger.current = button;
    setSelection(null);
    setHistoryAnchor(historyAnchor ? null : button.getBoundingClientRect());
  }

  /** Keyboard alternative to clicking a token: arrow keys move through the code, Enter opens the color. */
  function navigateTokens(event: KeyboardEvent) {
    const target = event.target as HTMLElement;
    const code = target.closest('.code');
    if (!code || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      selectElement(target);
      return;
    }
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const tokens = [...code.querySelectorAll<HTMLElement>('[data-scopes]')];
    tokens[Math.max(0, tokens.indexOf(target) + step)]?.focus();
  }

  return (
    <>
      <header className="toolbar">
        <h1><Icon name="symbol-color" /> Theme editor</h1>
        <div className="theme-picker">
          <label>Theme <Select value={theme?.name} onChange={(e) => switchTheme(e.target.value)}>
            {state.themes.map((t) => <option key={t.name} value={t.name}>{t.label}</option>)}
          </Select></label>
          {theme && <>
            <button className="icon-button" aria-haspopup="dialog" aria-label="New theme" title="New theme" onClick={() => openDialog({ kind: 'create' })}><Icon name="add" /></button>
            <button className="icon-button" aria-haspopup="dialog" aria-label={`Delete ${theme.label}`} title={`Delete ${theme.label}`} onClick={() => openDialog({ kind: 'delete', theme })}><Icon name="trash" /></button>
          </>}
        </div>
        <label>Sample <Select value={sample?.name} onChange={(e) => switchSample(e.target.value)}>
          {state.samples.map((s) => <option key={s.name}>{s.name}</option>)}
        </Select></label>
        {/* aria-disabled rather than disabled, so that using up the history does not drop keyboard focus. */}
        <div className="group">
          <button aria-disabled={position === 0} onClick={store.undo}><Icon name="discard" /> Undo</button>
          <button aria-disabled={position === history.length} onClick={store.redo}><Icon name="redo" /> Redo</button>
          <button aria-haspopup="dialog" aria-expanded={!!historyAnchor} onClick={(e) => toggleHistory(e.currentTarget)}><Icon name="history" /> History</button>
        </div>
        {isDemo && <span className="muted">Demo: changes are not saved. <a href="https://github.com/GitPaulo/vscode-themes">View on GitHub</a></span>}
        <span role="status" className="muted">
          {!isDemo && draft ? <><Icon name="sync" /> Saving…</>
            : notice?.history === history ? <><Icon name="check" /> {notice.text}</>
            : !isDemo && history.length > 0 && !error && <><Icon name="check" /> Saved</>}
        </span>
      </header>

      <div role="alert">
        {error && (
          <p className="message error">
            <Icon name="error" /> <span>{error}</span>
            <button onClick={() => { store.dismissError(); main.current?.focus(); }}><Icon name="close" /> Dismiss</button>
          </p>
        )}
        {state.problems.length > 0 && (
          <div className="message error">
            <Icon name="error" />
            <span>Fix these errors to continue editing:{'\n'}{state.problems.join('\n')}</span>
          </div>
        )}
      </div>

      {theme && sample && (
        <main ref={main} tabIndex={-1}>
          <section
            ref={preview}
            className="preview"
            aria-label="Theme preview"
            style={variables}
            onClick={(e) => selectElement(e.target as Element, e)}
            onKeyDown={navigateTokens}
          >
            {active && (active.isNew
              ? <Locate attribute="data-scopes" value={selection!.scopes.at(-1)!} />
              : <Locate attribute="data-ids" value={active.id} />)}
            <WorkbenchPreview fileName={sample.name} fileNames={state.samples.map((s) => s.name)}>
              <CodePreview key={sample.name} lines={lines} />
            </WorkbenchPreview>
          </section>
          <ColorList theme={theme} activeId={active?.id} colorOf={colorOf} onSelect={selectEntry} />
          {!active && <Tooltip theme={theme} colorOf={colorOf} />}
        </main>
      )}

      {dialog?.kind === 'create' && (
        <CreateTheme
          store={store}
          themes={state.themes}
          onClose={() => setDialog(null)}
          onCreated={({ name, label }) => finishDialog(name, `${label} created`)}
        />
      )}
      {dialog?.kind === 'delete' && (
        <DeleteTheme
          store={store}
          themes={state.themes}
          theme={dialog.theme}
          isDemo={isDemo}
          onClose={() => setDialog(null)}
          onDeleted={() => {
            const index = state.themes.findIndex((t) => t.name === dialog.theme.name);
            const neighbor = state.themes[index + 1] ?? state.themes[index - 1];
            finishDialog(neighbor.name, `${dialog.theme.label} deleted`);
          }}
        />
      )}

      {historyAnchor && (
        <Popover label="History" anchor={historyAnchor} place={placeBelow} onClose={close}>
          <History changes={history} position={position} onSelect={store.goTo} onClose={() => close('escape')} />
        </Popover>
      )}

      {theme && selection && active && (
        <Popover label={`Edit ${active.label.split(', ')[0]}`} anchor={selection.anchor} onClose={close}>
          <ColorEditor
            store={store}
            themes={state.themes}
            theme={theme}
            entry={active}
            choices={choices}
            applied={selection.scopes.length ? choices[applied] : undefined}
            scopes={selection.scopes}
            isPreviewed={isPreviewed}
            disabled={state.problems.length > 0}
            canOverride={!isDemo}
            colorOf={colorOf}
            onSwitch={(chosen) => setSelection({ ...selection, chosen })}
            onClose={() => close('escape')}
          />
        </Popover>
      )}
    </>
  );
}

function useHighlighted(name?: string, code?: string, markers?: string) {
  const [lines, setLines] = useState<Token[][]>([]);
  useEffect(() => {
    if (name === undefined || code === undefined || markers === undefined) return;
    let isCurrent = true;
    void highlight(code, languageOf(name), markers).then((result) => isCurrent && setLines(result));
    return () => { isCurrent = false; };
  }, [name, code, markers]);
  return lines;
}

function useUndoShortcuts(store: Store) {
  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'z' || !(e.metaKey || e.ctrlKey) || e.target instanceof HTMLInputElement) return;
      e.preventDefault();
      if (document.querySelector('dialog[open]')) return;
      void (e.shiftKey ? store.redo() : store.undo());
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [store]);
}
