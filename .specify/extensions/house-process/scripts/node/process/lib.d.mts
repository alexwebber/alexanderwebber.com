// The types of lib.mjs, for a project whose own tests or scripts import it: TypeScript reads this file for
// an import of `lib.mjs` (it ignores a .mjs file's own JSDoc unless `allowJs` is on). GitHub's answers are
// `any`. lib.test.mjs checks that the two files name the same exports.
import type { Context, Hooks, MainCommit, Report, Section } from './hooks.d.ts';

export type Env = Record<string, string | undefined>;
export interface Trigger { due: string; task: string }
export interface Candidate { task: string; times: number; home: string; next?: string; built?: string }
export interface Worktree { path: string; head: string; branch?: string }
export interface Check { name: string; state: 'green' | 'pending' | 'bad'; detail: string }
export interface Rollup { checks: Check[]; pending: Check[]; bad: Check[] }
export interface Place { where: string; text: string; file?: string }
export interface TreeDiff { added: string[]; removed: string[]; changed: string[]; same: number }
export interface ListDiff { added: string[]; removed: string[]; changed: string[] }
type When = RegExp | ((file: string) => boolean);
type Suite = NonNullable<Hooks['suites']>[number];
type Rule = NonNullable<NonNullable<Hooks['selfMerge']>['paths']>[number];

export const CLOUD: boolean;
export function firstLine(text: unknown): string;
export function run(cmd: string, args: string[], cwd?: string): string;
export function has(cmd: string, args?: string[]): boolean;
export function mergeEnv(base: Env, ...extras: (Record<string, unknown> | undefined)[]): Env;
export function repoFromRemote(url: string): string;
export function expandPath(path: string, root: string): string;

export function ghApi(path: string): any;
export function ghApiAll(path: string, options?: { maxPages?: number; key?: string }): any[];

export function loadHooks(root: string): Promise<{ hooks: Hooks; file: string | undefined }>;
export function loadContext(): Promise<Omit<Context, 'report'>>;
export function readYaml(root: string, file: string): any;

export function makeReport(): Report & { attention: boolean; section(title: string, body: () => void | Promise<void>): Promise<void> };
export function withExtras<C>(builtIns: Section<C>[], extras?: Section<C>[]): Section<C>[];
export function checkboxes(body: string | null | undefined): { ticked: string[]; unticked: string[] };

export function parseTriggers(data: unknown): Trigger[];
export function addDays(date: string, days: number): string;
export function dueTriggers(triggers: Trigger[], today: string, aheadDays: number): { due: Trigger[]; soon: Trigger[] };
export function todayIn(timeZone?: string, now?: Date): string;
export function parseCandidates(data: unknown): Candidate[];

export const MAIN_LOG_FORMAT: string;
export function parseMainLog(text: string): MainCommit[];
export function isPrMerge(commit: MainCommit): boolean;
export function directCommits(commits: MainCommit[], allowed?: string[], allow?: (commit: MainCommit) => boolean): MainCommit[];

export function parseWorktrees(text: string): Worktree[];
export function branchState(tip: string, main: { mergedTips: Set<string>; mainLine: Set<string>; isAncestor(tip: string): boolean }): 'merged' | 'new' | 'unmerged';

export function choosePr(pulls: any[], headSha: string): { pr: any; mergedHere: boolean };
export function rollup(checkRuns?: any[], statuses?: any[]): Rollup;
export function commitChecks(repo: string, sha: string): Rollup;
export function nameMatches(pattern: string | RegExp, name: string): boolean;
export function followVerdict(state: { previous?: string; run?: any; sinceMs: number; graceMs: number }): 'not_expected' | 'wait' | 'missing' | 'passed' | 'failed';

export function parseTerms(text: string): string[];
export function termMatchers(terms: string[]): RegExp[];
export function readTerms(hooks: Hooks, root: string, env?: Env): { terms: string[]; source: string; missing?: undefined } | { missing: string; terms?: undefined; source?: undefined };
export function addedLines(diff: string): { file: string; line: number; text: string }[];
export function findTerms(terms: string[], places: Place[], skip?: (file: string) => boolean): string[];

export function hashTree(dir: string): Map<string, string>;
export function diffTrees(before: Map<string, string>, after: Map<string, string>): TreeDiff;
export function pairRenamed<D extends TreeDiff>(diff: D, before: Map<string, string>, after: Map<string, string>): D & { renamed: { from: string; to: string }[] };
export function maskRoots(text: string, roots: string[], options?: { windows?: boolean }): string;
export function sortedJson(text: string): string;
export function settleChanged<D extends TreeDiff>(
  diff: D,
  sides: { before(path: string): Buffer; after(path: string): Buffer; normalise: { before(text: string, path: string): string; after(text: string, path: string): string } },
): D & { masked: string[] };
export function summarisePaths(paths: string[], limit: number): string[];
export function diffLockfiles(baseText: string, headText: string): ListDiff;

export function tail(text: string, count: number): string[];
export function playwrightCounts(report: any): string[];
export function matchesWhen(when: When, file: string): boolean;
export function suitesFor(suites: Suite[] | undefined, files: string[]): Suite[];
export function codeFiles(files: string[]): string[];

export const RECORD_PATHS: Rule[];
export const SELF_MERGED_LABEL: string;
export const REFUSED_LABELS: string[];
export function recordProblems(pr: any, files: any[], options?: { repo?: string; paths?: Rule[]; refuseLabels?: string[] }): string[];
export function checkProblems(rollup: Rollup): string[];
