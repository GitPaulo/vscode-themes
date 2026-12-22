import type { Entry } from '../server/state.ts';
import uiDescriptions from './uiDescriptions.json' with { type: 'json' };

/** What TextMate scopes mean. The longest matching prefix wins, so `keyword.control.if` uses `keyword.control`. */
const SCOPES: Record<string, string> = {
  brackethighlighter: 'Bracket pairs marked by the Bracket Highlighter extension.',
  'brackethighlighter.unmatched': 'Brackets without a partner, marked by the Bracket Highlighter extension.',
  'carriage-return': 'Visible carriage return characters.',
  comment: 'Comments.',
  'comment.block.documentation': 'Documentation comments.',
  constant: 'Constants and other fixed values.',
  'constant.character': 'Single characters.',
  'constant.character.escape': 'Escape sequences in strings, such as \\n.',
  'constant.language': 'Built-in values, such as true, false and null.',
  'constant.numeric': 'Numbers.',
  'constant.other.placeholder': 'Placeholders in format strings, such as %s.',
  emphasis: 'Italic text in Markdown.',
  entity: 'Names of things that are being defined.',
  'entity.name.function': 'Function and method names.',
  'entity.name.function.decorator': 'Decorators and annotations.',
  'entity.name.function.preprocessor': 'Preprocessor macro names.',
  'entity.name.namespace': 'Namespace names.',
  'entity.name.section': 'Headings and section names.',
  'entity.name.tag': 'Tag names in markup, such as div.',
  'entity.name.type': 'Names of classes, interfaces and other types.',
  'entity.other.attribute-name': 'Attribute names in markup and CSS selectors.',
  'entity.other.inherited-class': 'Names of parent classes.',
  invalid: 'Code the grammar considers invalid.',
  'invalid.deprecated': 'Deprecated code.',
  keyword: 'Language keywords.',
  'keyword.control': 'Control flow keywords, such as if and return.',
  'keyword.control.directive': 'Preprocessor directives, such as #include.',
  'keyword.control.import': 'Import and export keywords.',
  'keyword.operator': 'Operators, such as + and =.',
  'keyword.operator.expression': 'Operators written as words, such as typeof.',
  'keyword.operator.new': 'The new operator.',
  'keyword.other.unit': 'Letters that belong to a number, such as px or 0x.',
  markup: 'Formatted text in Markdown and similar files.',
  'markup.bold': 'Bold text in Markdown.',
  'markup.changed': 'Changed lines in diffs.',
  'markup.deleted': 'Deleted lines in diffs.',
  'markup.heading': 'Headings in Markdown.',
  'markup.inserted': 'Inserted lines in diffs.',
  'markup.italic': 'Italic text in Markdown.',
  'markup.quote': 'Block quotes in Markdown.',
  'message.error': 'Error messages.',
  meta: 'A larger section of code, such as a whole function or block.',
  'meta.decorator': 'Decorators and annotations.',
  'meta.diff': 'Headers and ranges in diffs.',
  'meta.object-literal.key': 'Keys in object literals.',
  'meta.preprocessor': 'Preprocessor lines.',
  punctuation: 'Punctuation, such as brackets, commas and semicolons.',
  'punctuation.definition.comment': 'Characters that start or end a comment.',
  'punctuation.definition.string': 'Quotes around strings.',
  'punctuation.definition.template-expression': 'Delimiters of values embedded in strings, such as ${ }.',
  'punctuation.section.embedded': 'Delimiters of code embedded in other code.',
  source: 'Code without a more specific meaning.',
  storage: 'Keywords that declare things.',
  'storage.modifier': 'Modifiers, such as public, static and async.',
  'storage.type': 'Declaration keywords and built-in types, such as const, class and int.',
  string: 'Strings.',
  'string.quoted.docstring': 'Documentation strings.',
  'string.regexp': 'Regular expressions.',
  strong: 'Bold text in Markdown.',
  support: 'Names provided by the language or its libraries.',
  'support.class': 'Built-in classes.',
  'support.constant': 'Built-in constants.',
  'support.function': 'Built-in functions.',
  'support.type': 'Built-in types.',
  'support.type.property-name': 'Property names in JSON and CSS.',
  'support.variable': 'Built-in variables.',
  text: 'Text without a more specific meaning.',
  token: 'Messages in the Output panel and logs.',
  'token.debug-token': 'Debug messages in logs.',
  'token.error-token': 'Error messages in logs.',
  'token.info-token': 'Information messages in logs.',
  'token.warn-token': 'Warning messages in logs.',
  unnecessary: 'Unused code.',
  variable: 'Variable names.',
  'variable.language': 'Built-in variables, such as this and self.',
  'variable.other.constant': 'Names of constants.',
  'variable.other.enummember': 'Members of enums.',
  'variable.other.object': 'Variables whose members are being accessed.',
  'variable.other.property': 'Properties of objects.',
  'variable.parameter': 'Function parameters.',
};

/** What semantic token types mean. Selectors can add modifiers and a language, as in `variable.readonly:java`. */
const SEMANTIC_TYPES: Record<string, string> = {
  class: 'Class names.',
  decorator: 'Decorators and annotations.',
  enum: 'Enum names.',
  enumMember: 'Members of enums.',
  function: 'Function names.',
  interface: 'Interface names.',
  macro: 'Macro names.',
  method: 'Method names.',
  namespace: 'Namespace, module and package names.',
  parameter: 'Function parameters.',
  property: 'Properties of objects.',
  struct: 'Struct names.',
  type: 'Type names that are not a class, interface or other specific kind.',
  typeParameter: 'Type parameters, such as T.',
  variable: 'Variable names.',
};

/** Describes the most specific scope that has a known meaning. */
export function describeScopes(scopes: string[]): string | undefined {
  for (const scope of scopes.toReversed()) {
    for (let prefix = scope; prefix; prefix = prefix.slice(0, Math.max(0, prefix.lastIndexOf('.')))) {
      if (Object.hasOwn(SCOPES, prefix)) return SCOPES[prefix];
    }
  }
}

export function describeEntry({ kind, label }: Entry): string | undefined {
  if (kind === 'ui') return (uiDescriptions as Record<string, string>)[label];
  if (kind === 'semantic') return SEMANTIC_TYPES[label.split(/[.:]/)[0]];
  // The first scope names the rule. A selector such as `source.js keyword` is about its last part.
  return describeScopes(label.split(', ')[0].split(' '));
}
