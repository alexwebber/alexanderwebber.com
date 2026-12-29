// The shape of a project's process/hooks.ts, for its type check: the file ends
// `} satisfies Hooks;`, so every function in it is typed from the context, with no annotations.
// See templates/process/hooks.ts for what each key does.

export interface Report {
  /** Prints a line; when not ok, starts it with "!" and marks the run as needing action. */
  flag(ok: boolean, text: string): boolean;
  /** Prints a line, with "!" when not ok, without failing the run. */
  note(ok: boolean, text: string): void;
}

/** What every hook function gets. */
export interface Context {
  root: string;
  repo: string;
  hooks: Hooks;
  hooksFile: string | undefined;
  cloud: boolean;
  /** git in the repository root; returns trimmed stdout. */
  git(...args: string[]): string;
  run(cmd: string, args: string[], cwd?: string): string;
  ghApi(path: string): any;
  ghApiAll(path: string, options?: { maxPages?: number; key?: string }): any[];
  report: Report;
}

export interface Step {
  label: string;
  command: string;
  cwd?: string;
  env?: Record<string, string | undefined>;
  /** Prints Playwright's counts per project from its JSON reporter. */
  playwright?: boolean;
}

/** pr-ready's context. */
export interface PrContext extends Context {
  base: string;
  head: string;
  branch: string;
  changed: string[];
  pr: any;
  step(step: Step): boolean;
  steps(steps: Step[]): boolean;
}

/** after-merge's context. */
export interface MergeContext extends Context {
  pr: any;
  sha: string;
}

export interface Section<C> {
  title: string;
  /** The start of a built-in section's title to follow; without it the section goes last. */
  after?: string;
  run(ctx: C): void | Promise<void>;
}

export interface MainCommit {
  sha: string;
  parents: string[];
  authorEmail: string;
  committerEmail: string;
  date: string;
  subject: string;
  files: string[];
}

export interface Hooks {
  repo?: string;
  timeZone?: string;
  coreNpm?: string[];
  holds?: Record<string, string>;
  settled?: Record<number, string>;
  mainCommits?: { allowed?: string[]; allow?(commit: MainCommit): boolean; label?: string };
  privateTerms?: { file?: string; ciCheck?: string | RegExp; skip?(file: string): boolean };
  env?: Record<string, string | undefined>;
  prepare?: Step[];
  touchedTests?(files: string[], ctx: PrContext): Step[] | undefined;
  touchedSuites?: string[];
  suites?: { name: string; when: RegExp | ((file: string) => boolean); steps: Step[] }[];
  build?: {
    command: string;
    output: string;
    env?: Record<string, string | undefined>;
    /** Takes out of a built text file what changes on every build; `file` is relative to `output`. */
    normalise?(text: string, file: string): string;
  };
  afterMerge?: { workflows?: string[]; deployJob?: RegExp; graceMinutes?: number };
  live?: {
    url?: string | ((ctx: Context) => string | undefined | Promise<string | undefined>);
    paths?: string[];
    hideUrl?: boolean;
    check?(url: string, specs: { path: string; text?: string }[], ctx: Context): Promise<{ path: string; ok: boolean; got: string }[]>;
  };
  selfMerge?: {
    /** Turns self-merge off for a project whose norms don't allow it yet. */
    off?: boolean;
    /** The record rules, replacing the default (a new decision; lessons added or removed). README.md files never count. */
    paths?: { match: RegExp | ((path: string) => boolean); statuses?: ('added' | 'modified' | 'removed' | 'renamed')[] }[];
    /** Labels that keep a PR for the owner. Default: background, draft-slice. */
    refuseLabels?: string[];
    method?: 'merge' | 'squash' | 'rebase';
  };
  sections?: {
    'session-start'?: Section<Context>[];
    'pr-ready'?: Section<PrContext>[];
    'after-merge'?: Section<MergeContext>[];
  };
}
