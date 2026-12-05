// Writing's look is the CV's (spec 005 T041; FR-003, research.md R7; contracts/gate.md *Look*): the base
// colour tokens in src/sections/writing/styles/writing.css are a copy of the CV's (Principle VII: copied,
// not imported), light and dark, so the copy can't drift. Lifting them into src/shared/design/ retires
// this check (BACKLOG.md).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');

/** The `--color-*` tokens of a theme's light block and of its dark block (`prefers-color-scheme: dark`). */
function colourTokens(css: string, theme: string): { light: Record<string, string>; dark: Record<string, string> } {
  const block = (from: number) => css.slice(css.indexOf('{', from) + 1, css.indexOf('}', from));
  const tokens = (text: string) => Object.fromEntries([...text.matchAll(/(--color-[a-z-]+):\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!.trim()]));
  const light = css.indexOf(`.${theme} {`);
  const media = css.indexOf('@media (prefers-color-scheme: dark)');
  const dark = css.indexOf(`.${theme} {`, media);
  if (light === -1 || media === -1 || dark === -1) throw new Error(`no light and dark .${theme} blocks`);
  return { light: tokens(block(light)), dark: tokens(block(dark)) };
}

const cv = colourTokens(read('src/sections/cv/styles/cv.css'), 'theme-cv');
const writing = colourTokens(read('src/sections/writing/styles/writing.css'), 'theme-writing');

describe("Writing's base tokens", () => {
  it('reads the ten base colour tokens from both stylesheets, light and dark', () => {
    for (const set of [cv.light, cv.dark, writing.light, writing.dark]) expect(Object.keys(set)).toHaveLength(10);
  });

  it.each(['light', 'dark'] as const)("are the CV's, in %s mode", (mode) => {
    expect(writing[mode]).toEqual(cv[mode]);
  });

  it('use the CV\'s fonts and weight, and no lane colours', () => {
    const css = read('src/sections/writing/styles/writing.css');
    expect(css).toMatch(/--font-sans: var\(--font-cv-text, system-ui, sans-serif\);/);
    expect(css).toMatch(/--writing-display: var\(--font-cv-display, var\(--font-sans\)\);/);
    expect(css).toMatch(/--weight-bold: 600;/);
    expect(css).not.toMatch(/--[a-z-]*lane/);
  });

  it('import nothing from the CV section (Principle VII)', () => {
    expect(read('src/sections/writing/styles/writing.css')).not.toMatch(/@import|url\(/);
  });
});
