// Writing's read interface (specs/005-writing/research.md R1 to R3): loads data/writing/ once, through
// files.ts, and refuses to return anything while any file fails its schema or layout, or any rule of
// validate.ts fails (a take still `by: agent` among them). So no page, preview or dev server can render
// what the gate would refuse. Warnings (fewer than three items) don't stop it. The DataValidationError
// names file, entry, field and rule, never the text, and the build's first hook stops on the same
// issues before Astro empties dist/ (integration.ts).
import { DataValidationError } from '../../../../shared/storage/index.ts';
import { writingRules } from '../../validate.ts';
import { loadWritingData, type WritingData } from './files.ts';

export class WritingStore {
  readonly #root: string;
  readonly #schemaRoot: string;
  #loaded: { data: WritingData | undefined } | undefined;

  /**
   * `root` holds data/writing/: the repository, or a preview's or a drill's folder. `schemaRoot` holds
   * schemas/ when it lives elsewhere (a preview's folder holds only data/).
   */
  constructor(root: string = process.cwd(), schemaRoot: string = root) {
    this.#root = root;
    this.#schemaRoot = schemaRoot;
  }

  /** Writing's files, or undefined when there is no Writing (no data/writing/section.yaml). Throws DataValidationError on any error. */
  load(): WritingData | undefined {
    if (this.#loaded) return this.#loaded.data;
    const { data, issues } = loadWritingData(this.#root, this.#schemaRoot);
    if (data) issues.push(...writingRules(data));
    const errors = issues.filter((issue) => issue.severity === 'error');
    if (errors.length > 0) throw new DataValidationError(errors);
    this.#loaded = { data };
    return data;
  }
}
