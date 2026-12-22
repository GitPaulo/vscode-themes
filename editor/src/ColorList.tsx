import { useState } from 'react';
import type { Entry, Theme } from '../server/state.ts';
import { shorten } from './colors.ts';
import { Icon, Swatch } from './controls.tsx';

const GROUPS = [
  { kind: 'syntax', title: 'Syntax' },
  { kind: 'semantic', title: 'Semantic' },
  { kind: 'ui', title: 'UI' },
] as const;

interface Props {
  theme: Theme;
  activeId?: string;
  colorOf: (entry: Entry) => string;
  onSelect: (entry: Entry, row: HTMLElement) => void;
}

/** Every color of the theme, with search. */
export function ColorList({ theme, activeId, colorOf, onSelect }: Props) {
  const [query, setQuery] = useState('');
  const words = query.toLowerCase().split(/\s+/);
  const matches = theme.entries.filter((e) => {
    const text = `${e.label} ${colorOf(e)}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });

  return (
    <aside className="side-panel" aria-label="All colors">
      <p className="muted">Click anything in the preview to edit its color, or find one here.</p>
      <div className="search">
        <Icon name="search" />
        <input type="search" placeholder="Filter by name, scope or hex" aria-label="Filter colors" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div role="status">{matches.length === 0 && <p className="muted">No colors match “{query}”.</p>}</div>
      <div className="color-list">
        {GROUPS.map(({ kind, title }) => {
          const entries = matches.filter((e) => e.kind === kind);
          return entries.length > 0 && (
            <section key={kind}>
              <h2>{title} <small className="muted">{entries.length}</small></h2>
              {entries.map((e) => {
                const { first, others } = shorten(e.label);
                return (
                  <button key={e.id} data-ids={e.id} aria-haspopup="dialog" aria-pressed={e.id === activeId} onClick={(event) => onSelect(e, event.currentTarget)}>
                    <Swatch color={colorOf(e)} />
                    <span>{first}</span>
                    {others.length > 0 && <small className="muted">+{others.length}</small>}
                  </button>
                );
              })}
            </section>
          );
        })}
      </div>
    </aside>
  );
}
