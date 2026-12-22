import { useEffect, useRef } from 'react';
import { shorten } from './colors.ts';
import { Icon, Swatch } from './controls.tsx';
import type { Change } from './store.ts';

interface Props {
  /** Oldest first. */
  changes: readonly Change[];
  /** How many of the changes apply. */
  position: number;
  /** `null` stands for the start, before all changes. */
  onSelect: (change: Change | null) => void;
  onClose: () => void;
}

/** Every change since the page was opened, newest first. Choosing one goes back or forward to it. */
export function History({ changes, position, onSelect, onClose }: Props) {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    list.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }, [position]);

  return (
    <div className="history">
      <div className="title">
        <h2>History</h2>
        <button className="icon-button" aria-label="Close" onClick={onClose}><Icon name="close" /></button>
      </div>
      {changes.length === 0 ? <p className="muted">No changes yet. Colors you change are listed here.</p> : (
        <ol ref={list} reversed>
          {changes.map((change, i) => (
            <li key={i}>
              <button className={i >= position ? 'undone' : undefined} aria-current={i === position - 1 || undefined} onClick={() => onSelect(change)}>
                <ChangeSummary change={change} isUndone={i >= position} />
              </button>
            </li>
          )).reverse()}
          <li>
            <button aria-current={position === 0 || undefined} onClick={() => onSelect(null)}>Before all changes</button>
          </li>
        </ol>
      )}
    </div>
  );
}

function ChangeSummary({ change: { target, before, after }, isUndone }: { change: Change; isUndone: boolean }) {
  const { first, others } = shorten(target.rule ?? String(target.path[1]));
  const color = (value: string) => <><Swatch color={value} /> <code>{value}</code></>;
  return (
    <>
      <span>
        <span className="name">{first}</span>
        {others.length > 0 && <small className="muted">+{others.length}</small>}
        <small className="muted">{isUndone && 'Undone · '}{target.file.split('/')[0]}</small>
      </span>
      <span className="muted">
        {before === null ? 'Added' : after === null ? 'Removed' : <>{color(before)} <Icon name="arrow-right" /></>}
        {color((after ?? before)!)}
      </span>
    </>
  );
}
