import type { ComponentProps, CSSProperties } from 'react';
import '@vscode/codicons/dist/codicon.css';

/** A decorative VS Code icon. Names: https://microsoft.github.io/vscode-codicons/dist/codicon.html */
export const Icon = ({ name }: { name: string }) => <i className={`codicon codicon-${name}`} aria-hidden="true" />;

export const Swatch = ({ color }: { color: string }) => <i className="swatch" style={{ '--swatch': color } as CSSProperties} />;

/** A native select with an arrow that respects its padding. */
export const Select = (props: ComponentProps<'select'>) => (
  <span className="select">
    <select {...props} />
    <Icon name="chevron-down" />
  </span>
);
