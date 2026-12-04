export type EmphasisParts = { before: string; emphasis: string; after: string };

/**
 * Splits `text` around the `emphasis` substring, so the data stays free of
 * HTML. Fails the build if the substring is missing or ambiguous: a typo in
 * the JSON must not silently drop the highlight.
 */
export function splitEmphasis(text: string, emphasis: string): EmphasisParts {
  const start = text.indexOf(emphasis);
  if (!emphasis || start === -1) {
    throw new Error(`Emphasis not found in text.\n  emphasis: "${emphasis}"\n  text: "${text}"`);
  }
  if (text.indexOf(emphasis, start + 1) !== -1) {
    throw new Error(`Emphasis occurs more than once in text: "${emphasis}"`);
  }
  return {
    before: text.slice(0, start),
    emphasis,
    after: text.slice(start + emphasis.length),
  };
}

/**
 * Small typesetting fixes for display text: an em dash never starts a line
 * (non-breaking space before it).
 */
export function typeset(text: string): string {
  return text.replace(/ —/g, ' —');
}
