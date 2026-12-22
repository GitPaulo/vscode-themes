import { memo } from 'react';
import { colored, ui } from './colors.ts';
import type { Token } from './highlight.ts';

const CURRENT_LINE = 2;

/** Colors come from CSS variables, so this does not re-render while a color is being changed. */
export const CodePreview = memo(function CodePreview({ lines }: { lines: Token[][] }) {
  return (
    <pre className="code" role="region" aria-label="Code. Use the left and right arrow keys to move between tokens, and Enter to edit a color." tabIndex={0} {...ui({ bg: 'editor.background', fg: 'editor.foreground' })}>
      {lines.map((tokens, i) => (
        <div key={i} className="line" {...(i === CURRENT_LINE && ui({ bg: 'editor.lineHighlightBackground' }))}>
          <span className="line-number" {...ui({ fg: 'editorLineNumber.foreground', bg: 'editorGutter.background' })}>
            {i + 1}
          </span>
          {tokens.map((token, j) => <CodeToken key={j} token={token} />)}
        </div>
      ))}
    </pre>
  );
});

function CodeToken({ token }: { token: Token }) {
  if (!token.text.trim()) return token.text;
  const { style, ...data } = colored({ fg: token.rule === null ? 'ui:editor.foreground' : `syntax:${token.rule}` }, token.scopes);
  return (
    <span
      {...data}
      tabIndex={-1}
      style={{
        ...style,
        fontStyle: token.italic ? 'italic' : undefined,
        fontWeight: token.bold ? 'bold' : undefined,
        textDecoration: [token.underline && 'underline', token.strikethrough && 'line-through'].filter(Boolean).join(' ') || undefined,
      }}
    >
      {token.text}
    </span>
  );
}
