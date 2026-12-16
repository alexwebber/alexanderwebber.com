// Writing's entry for the home page (spec 006 T036; contracts/section-entries.md; FR-013): live only
// once Writing has a brief its store accepts; a take still the agent's never counts; the line is the
// approved one.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WRITING_LINE, writingHome } from '../../../src/sections/writing/home/state.ts';
import { REPO_ROOT, tempRepo, type TempRepo } from '../../helpers/temp-repo.ts';
import { brief, writeWriting, writingFiles } from '../../helpers/writing.ts';

let repo: TempRepo;
beforeEach(() => {
  repo = tempRepo();
});
afterEach(() => repo.cleanup());

const state = () => writingHome(repo.root, REPO_ROOT);

describe('writingHome', () => {
  it('is not live with no Writing folder', () => {
    expect(state()).toEqual({ live: false, href: '/writing/', line: WRITING_LINE });
  });

  it('is not live with the section but no brief', () => {
    writeWriting(repo.root, { ...writingFiles(), briefs: [] });
    expect(state().live).toBe(false);
  });

  it("is not live while the only brief's take is still the agent's", () => {
    writeWriting(repo.root, { ...writingFiles(), briefs: [brief({ take: { by: 'agent', text: 'A made-up take the owner has not made his own.' } })] });
    expect(state().live).toBe(false);
  });

  it("is live once a brief with the owner's take is accepted", () => {
    writeWriting(repo.root, writingFiles());
    expect(state()).toEqual({ live: true, href: '/writing/', line: WRITING_LINE });
  });

  it("holds the owner's approved line (8 Dec 2026)", () => {
    expect(WRITING_LINE).toBe('Agentic Perspectives, a weekly brief on where agentic software engineering is heading.');
  });
});
