import { useEffect, useRef, useState } from 'react';
import { HexAlphaColorPicker } from 'react-colorful';
import type { Entry, Theme } from '../server/state.ts';
import { sameTarget } from '../server/target.ts';
import { isPlainRule, shorten } from './colors.ts';
import { Icon, Swatch } from './controls.tsx';
import { describeEntry } from './descriptions.ts';
import type { Store } from './store.ts';

interface Props {
  store: Store;
  themes: Theme[];
  theme: Theme;
  entry: Entry;
  /** What can be edited for the clicked element, including `entry`. */
  choices: Entry[];
  /** TextMate scopes of the clicked token. */
  scopes: string[];
  isPreviewed: boolean;
  disabled: boolean;
  /** Overrides are about files, so they are only offered where files can be saved. */
  canOverride: boolean;
  colorOf: (entry: Entry) => string;
  onSwitch: (entry: Entry) => void;
  onClose: () => void;
}

export function ColorEditor({ store, themes, theme, entry, choices, scopes, isPreviewed, disabled, canOverride, colorOf, onSwitch, onClose }: Props) {
  const color = colorOf(entry);
  const affected = themes.filter((t) => t.entries.some((e) => sameTarget(e, entry)));
  const override = { file: `${theme.name}/metadata.json`, path: ['colors', entry.label] };
  const isOverride = sameTarget(entry, override);
  const { first, others } = shorten(entry.label);
  const description = describeEntry(entry);
  /** Stays the same while a rule is being added. */
  const identity = `${theme.name} ${entry.rule ?? entry.id}`;

  return (
    <div className="color-editor">
      <div className="title">
        <h2>{first}</h2>
        <button className="icon-button" aria-label="Close" onClick={onClose}><Icon name="close" /></button>
      </div>
      {description && <p className="description">{description}</p>}

      {choices.length > 1 && (
        <div className="related" role="group" aria-label="Colors of the selected element">
          {choices.map((e) => (
            <button key={e.id} aria-pressed={e === entry} onClick={() => onSwitch(e)}>
              {e.isNew ? <Icon name="add" /> : <Swatch color={colorOf(e)} />} <ChoiceLabel label={e.label} />
            </button>
          ))}
        </div>
      )}

      <div className="controls" inert={disabled}>
        <HexAlphaColorPicker key={identity} color={color} onChange={(value) => store.change(entry, value)} />
        <div className="actions">
          <HexInput
            key={identity}
            color={color}
            isNew={!!entry.isNew}
            onSubmit={(value) => { store.change(entry, value); store.flush(); }}
            onAbandon={(text) => store.reportError(`${first} was not changed, because “${text}” is not a color.`)}
          />
          {canOverride && entry.kind === 'ui' && (isOverride
            ? <button onClick={() => store.save(override, null)}><Icon name="trash" /> Remove override</button>
            : <button onClick={() => store.save(override, color)}><Icon name="add" /> Override in {theme.name}</button>)}
          {isPlainRule(theme, entry) && (
            <button onClick={(e) => {
              // This button goes away with the rule, so keep the keyboard focus in the dialog.
              e.currentTarget.closest<HTMLElement>('[role=dialog]')?.focus();
              void store.save(entry, null);
            }}><Icon name="trash" /> Remove rule</button>
          )}
        </div>
      </div>

      {entry.isNew && <p className="muted hint"><Icon name="info" /> Not in {theme.name} yet. Choose a color to add it.</p>}
      <dl>
        {!entry.isNew && <><dt>Affects</dt><dd>{affected.map((t) => t.name).join(', ')}</dd></>}
        <dt>{entry.isNew ? 'Added to' : 'Defined in'}</dt>
        <dd><code>src/{entry.file}</code></dd>
        {scopes.length > 0 && <><dt>Token</dt><dd><Disclosure summary={scopes.at(-1)!}>{scopes.join(' › ')}</Disclosure></dd></>}
        {others.length > 0 && <><dt>Rule</dt><dd><Disclosure summary={`${others.length + 1} scopes`}>{entry.label}</Disclosure></dd></>}
      </dl>

      {entry.kind === 'semantic'
        ? <p className="muted hint"><Icon name="info" /> Semantic colors need a language server. Check them in VS Code (F5).</p>
        : !isPreviewed && <p className="muted hint"><Icon name="info" /> Not visible in this preview.</p>}
    </div>
  );
}

function ChoiceLabel({ label }: { label: string }) {
  const { first, others } = shorten(label);
  return <>{first}{others.length > 0 && <small className="muted">+{others.length}</small>}</>;
}

const Disclosure = ({ summary, children }: { summary: string; children: string }) => (
  <details>
    <summary>{summary}</summary>
    <small>{children}</small>
  </details>
);

const isColor = (text: string) => /^#?([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(text);
const withHash = (text: string) => (text.startsWith('#') ? text : `#${text}`);

interface HexInputProps {
  color: string;
  /** Whether choosing the current color is a change too, because it adds a rule. */
  isNew: boolean;
  onSubmit: (value: string) => void;
  /** Called when the field goes away with text that is not a color. */
  onAbandon: (text: string) => void;
}

function HexInput({ color, isNew, onSubmit, onAbandon }: HexInputProps) {
  const [text, setText] = useState(color);
  const [isRejected, setIsRejected] = useState(false);
  const [shownColor, setShownColor] = useState(color);

  const show = (value: string) => {
    setText(value);
    setIsRejected(false);
  };
  if (color !== shownColor) {
    setShownColor(color);
    // The color can also change because an earlier one was saved. That must not replace what is being typed.
    if (text === shownColor || isRejected) show(color);
  }

  const submit = (input: string) => {
    const value = withHash(input);
    const isValid = isColor(input);
    setIsRejected(!isValid);
    if (isValid) setText(value);
    if (isValid && (isNew || value !== color)) onSubmit(value);
  };

  // Clicking elsewhere can remove the field before it loses focus, so do not count on `onBlur` to save what was typed.
  const leave = useRef<() => void>(undefined);
  useEffect(() => {
    leave.current = text === color ? undefined : () => (isColor(text) ? onSubmit(withHash(text)) : onAbandon(text));
  });
  useEffect(() => () => leave.current?.(), []);

  return (
    <>
      <label>Hex <input
        className="hex"
        aria-invalid={isRejected}
        aria-describedby={isRejected ? 'hex-error' : undefined}
        spellCheck={false}
        autoComplete="off"
        value={text}
        onChange={(e) => {
          const input = e.target.value.trim();
          show(input);
          // Save complete colors at once, rather than relying on the field losing focus. Shorter ones may be unfinished.
          if (/^#?([\da-f]{6}|[\da-f]{8})$/i.test(input)) submit(input);
        }}
        onBlur={() => text !== color && submit(text)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit(text);
          if (e.key === 'Escape' && text !== color) {
            // The first Escape reverts the text; the next one closes the popover.
            e.stopPropagation();
            show(color);
          }
        }}
      /></label>
      {isRejected && <p id="hex-error" role="alert" className="hex-error">Not saved. Use #RGB, #RGBA, #RRGGBB or #RRGGBBAA.</p>}
    </>
  );
}
