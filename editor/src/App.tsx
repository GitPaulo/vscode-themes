import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent } from 'react';
import type { Entry } from '../server/state.ts';
import { CodePreview } from './CodePreview.tsx';
import { ColorEditor } from './ColorEditor.tsx';
import { ColorList } from './ColorList.tsx';
import { cssVariable, newRuleId, tokenChoices } from './colors.ts';
import { Icon, Select } from './controls.tsx';
import { highlight, languageOf, markerRules, type Token } from './highlight.ts';
import { anchorOf, type Box } from './placement.ts';
import { Popover } from './Popover.tsx';
import { sameTarget, type Store } from './store.ts';
import { Locate, Tooltip } from './Tooltip.tsx';
import { WorkbenchPreview } from './WorkbenchPreview.tsx';

interface Selection {
  /** Entries used by the clicked element; the editor offers all of them. */
  ids: string[];
  activeId: string;
  scopes: string[];
  /** Offers a rule for this scope, which the theme does not have yet. */
  newScope?: string;
  anchor: Box;
}

interface Props {
  store: Store;
  /** Whether this is the published site, which cannot save. */
  isDemo: boolean;
}

export function App({ store, isDemo }: Props) {
  const { state, draft, error, canUndo, canRedo } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const [themeName, setThemeName] = useState('default');
  const [sampleName, setSampleName] = useState('ts.ts');
  const [selection, setSelection] = useState<Selection | null>(null);
  const [isPreviewed, setIsPreviewed] = useState(true);
  const main = useRef<HTMLElement>(null);
  const preview = useRef<HTMLElement>(null);
  /** Gets focus back when the color editor closes. */
  const trigger = useRef<HTMLElement>(null);

  const theme = state?.themes.find((t) => t.name === themeName) ?? state?.themes[0];
  const sample = state?.samples.find((s) => s.name === sampleName) ?? state?.samples[0];
  const markers = useMemo(() => theme && markerRules(theme.tokenColors), [theme]);
  const lines = useHighlighted(sample?.name, sample?.code, markers);
  const newEntry = useMemo<Entry | undefined>(() => {
    if (!theme || !selection?.newScope) return undefined;
    const current = theme.entries.find((e) => e.id !== newRuleId(theme) && selection.ids.includes(e.id));
    return { ...theme.newRule, id: newRuleId(theme), kind: 'syntax', label: selection.newScope, scope: selection.newScope, value: current?.value ?? '#ffffff' };
  }, [theme, selection]);
  const findEntry = (id?: string) => theme?.entries.find((e) => e.id === id) ?? (newEntry?.id === id ? newEntry : undefined);
  const active = findEntry(selection?.activeId);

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
    if (reason === 'escape') trigger.current?.focus({ preventScroll: true });
  }, []);

  if (!state) return <p className="message">{error ?? 'Loading…'}</p>;

  const colorOf = (entry: Entry) => (draft && sameTarget(draft.target, entry) ? draft.value : entry.value);
  const variables = Object.fromEntries(theme?.entries.map((e) => [cssVariable(e.id), colorOf(e)]) ?? []) as CSSProperties;

  function switchTheme(name: string) {
    setThemeName(name);
    // UI colors mean the same in every theme; syntax rules do not.
    if (!selection?.activeId.startsWith('ui:')) setSelection(null);
  }

  function selectElement(target: Element, point?: { clientX: number; clientY: number }) {
    const element = target.closest<HTMLElement>('[data-ids]');
    const currentIds = element?.dataset.ids?.split(' ') ?? [];
    if (!theme || !element || !currentIds.length) return;
    const scopes = element.dataset.scopes?.split(' ') ?? [];
    const { ids, newScope } = scopes.length ? tokenChoices(theme, currentIds[0], scopes) : { ids: currentIds };
    trigger.current = element;
    setSelection({ ids, activeId: ids[0], scopes, newScope, anchor: anchorOf(element, point) });
  }

  function selectEntry(entry: Entry, row: HTMLElement) {
    trigger.current = row;
    setSelection({ ids: [entry.id], activeId: entry.id, scopes: [], anchor: row.getBoundingClientRect() });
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
        <label>Theme <Select value={theme?.name} onChange={(e) => switchTheme(e.target.value)}>
          {state.themes.map((t) => <option key={t.name} value={t.name}>{t.label}</option>)}
        </Select></label>
        <label>Sample <Select value={sample?.name} onChange={(e) => setSampleName(e.target.value)}>
          {state.samples.map((s) => <option key={s.name}>{s.name}</option>)}
        </Select></label>
        {/* aria-disabled rather than disabled, so that using up the history does not drop keyboard focus. */}
        <div className="group">
          <button aria-disabled={!canUndo} onClick={store.undo}><Icon name="discard" /> Undo</button>
          <button aria-disabled={!canRedo} onClick={store.redo}><Icon name="redo" /> Redo</button>
        </div>
        {isDemo && <span className="muted">Demo: changes are not saved. <a href="https://github.com/GitPaulo/vscode-themes">View on GitHub</a></span>}
        <span role="status" className="muted">
          {!isDemo && (draft ? <><Icon name="sync" /> Saving…</> : (canUndo || canRedo) && !error && <><Icon name="check" /> Saved</>)}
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
            {active && (active === newEntry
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

      {theme && selection && active && (
        <Popover label={`Edit ${active.label.split(', ')[0]}`} anchor={selection.anchor} onClose={close}>
          <ColorEditor
            store={store}
            themes={state.themes}
            theme={theme}
            entry={active}
            related={selection.ids.flatMap((id) => findEntry(id) ?? [])}
            scopes={selection.scopes}
            isPreviewed={isPreviewed}
            disabled={state.problems.length > 0}
            canOverride={!isDemo}
            colorOf={colorOf}
            onSwitch={(e) => setSelection({ ...selection, activeId: e.id })}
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
      void (e.shiftKey ? store.redo() : store.undo());
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [store]);
}
