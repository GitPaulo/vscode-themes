/** @jsxRuntime automatic */
import { Fragment, Suspense, useCallback, useState, type ComponentProps, type ReactNode } from 'react';
import * as Icons from './icons';

interface Props<T> extends Omit<ComponentProps<'ul'>, 'onSelect'> {
  items: readonly T[];
  render?: (item: T, index: number) => ReactNode;
  onSelect(item: T): void;
}

/* Generic components need a constraint or a comma to tell them apart from a tag. */
const identity = <T,>(value: T): T => value;
const pick = <T extends object, K extends keyof T>(from: T, key: K) => from[key];

export function List<T extends { id: string; label?: string }>({ items, render, onSelect, children, ...rest }: Props<T>) {
  const [active, setActive] = useState<T | null>(null);
  const select = useCallback((item: T) => () => { setActive(item); onSelect(item); }, [onSelect]);

  if (!items.length) return <p className="empty">Nothing here &mdash; add an item &amp; try again &#169; &#xA9;</p>;

  return (
    <Suspense fallback={<Icons.Spinner size={16} />}>
      {/* A comment inside markup */}
      <ul {...rest} role='list' aria-label="Items" data-count={items.length} hidden={false} style={{ color: 'red', '--gap': `${4 * 2}px` } as object}>
        {items.map((item, index) => (
          <li key={item.id} className={`item ${item === active ? 'on' : ''}`} onClick={select(item)}>
            {render?.(item, index) ?? item.label}
          </li>
        ))}
      </ul>
      <>
        <input type="text" disabled defaultValue={"text"} onChange={async (event) => { await identity(event); }} />
        <svg:circle xlink:href="#a" r={1.5e1} />
        <my-element some-attribute />
        <Fragment key="end">{active && <strong>{active.label!}</strong>}{children}</Fragment>
        <List<T> items={items} onSelect={onSelect} render={(item) => <em>{pick(item, 'id')}</em>} />
        Plain text, {'a string'} and {null}{undefined}{true}
      </>
    </Suspense>
  );
}

List.displayName = 'List' satisfies string;
export default List;
