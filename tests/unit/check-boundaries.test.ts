import { afterEach, describe, expect, it } from 'vitest';
import { checkBoundaries, importsOf } from '../../scripts/check-boundaries.ts';
import { tempRepo, type TempRepo } from '../helpers/temp-repo.ts';

let repo: TempRepo;
afterEach(() => repo?.cleanup());

describe('check-boundaries', () => {
  it('finds static, re-export and dynamic imports', () => {
    expect(
      importsOf(`import a from './a.ts';\nimport type { B } from "../b.ts";\nimport './c.css';\nexport { d } from './d.ts';\nconst e = await import('./e.ts');`),
    ).toEqual(['./a.ts', '../b.ts', './c.css', './d.ts', './e.ts']);
  });

  it('allows sections to use shared plumbing and themselves', () => {
    repo = tempRepo();
    repo.write('src/sections/running/pages/a.astro', "---\nimport Base from '../../../shared/layout/Base.astro';\nimport { x } from '../domain/x.ts';\n---\n");
    repo.write('src/shared/format/a.ts', "import { y } from '../storage/index.ts';\n");
    expect(checkBoundaries(repo.root)).toEqual([]);
  });

  it('rejects shared -> section and section -> section imports', () => {
    repo = tempRepo();
    repo.write('src/shared/layout/Nav.ts', "import { routes } from '../../sections/running/integration.ts';\n");
    repo.write('src/sections/cv/pages/a.ts', "import { goals } from '../../running/domain/goals.ts';\n");
    expect(checkBoundaries(repo.root)).toEqual([
      { file: 'src/sections/cv/pages/a.ts', specifier: '../../running/domain/goals.ts', message: 'section "cv" must not import section "running"' },
      { file: 'src/shared/layout/Nav.ts', specifier: '../../sections/running/integration.ts', message: 'shared plumbing must not import section "running"' },
    ]);
  });

  // Spec 006 (contracts/section-entries.md, The boundary rule): one case per row, allowed and refused.
  it('allows the home page to import itself, shared plumbing and each section\'s home/ entry', () => {
    repo = tempRepo();
    repo.write(
      'src/home/routes/index.astro',
      "---\nimport Base from '../../shared/layout/Base.astro';\nimport { homeText } from '../text.ts';\nimport { homeHero } from '../../sections/cv/home/hero.ts';\nimport RunningDoor from '../../sections/running/home/RunningDoor.astro';\n---\n",
    );
    repo.write('src/home/text.ts', "import { canonicalJson } from '/src/shared/format/canonical-json.ts';\nimport { writingHome } from '/src/sections/writing/home/state.ts';\n");
    expect(checkBoundaries(repo.root)).toEqual([]);
  });

  it('refuses the home page importing a section outside its home/ entry', () => {
    repo = tempRepo();
    repo.write('src/home/routes/index.astro', "---\nimport { loadCv } from '../../sections/cv/data/cv.ts';\nimport { homeless } from '../../sections/running/homeless.ts';\n---\n");
    expect(checkBoundaries(repo.root)).toEqual([
      { file: 'src/home/routes/index.astro', specifier: '../../sections/cv/data/cv.ts', message: 'the home page may import only section "cv"\'s home/ entry' },
      { file: 'src/home/routes/index.astro', specifier: '../../sections/running/homeless.ts', message: 'the home page may import only section "running"\'s home/ entry' },
    ]);
  });

  it('keeps a section\'s home/ entry inside its section: its own section and shared only', () => {
    repo = tempRepo();
    repo.write('src/sections/cv/home/hero.ts', "import { loadCv } from '../data/cv.ts';\nimport { formatDate } from '../../../shared/format/date.ts';\n");
    repo.write('src/sections/running/home/RunningDoor.astro', "---\nimport { cv } from '../../cv/home/hero.ts';\n---\n");
    expect(checkBoundaries(repo.root)).toEqual([
      { file: 'src/sections/running/home/RunningDoor.astro', specifier: '../../cv/home/hero.ts', message: 'section "running" must not import section "cv"' },
    ]);
  });

  it('refuses any import of the home page from outside src/home/', () => {
    repo = tempRepo();
    repo.write('src/shared/layout/Header.astro', "---\nimport { homeText } from '../../home/text.ts';\n---\n");
    repo.write('src/sections/cv/pages/cv.astro', "---\nimport { x } from '../../../home/text.ts';\n---\n");
    repo.write('src/pages/index.astro', "---\nimport Home from '/src/home/routes/index.astro';\n---\n");
    expect(checkBoundaries(repo.root)).toEqual([
      { file: 'src/pages/index.astro', specifier: '/src/home/routes/index.astro', message: 'only src/home/ may import the home page' },
      { file: 'src/sections/cv/pages/cv.astro', specifier: '../../../home/text.ts', message: 'only src/home/ may import the home page' },
      { file: 'src/shared/layout/Header.astro', specifier: '../../home/text.ts', message: 'only src/home/ may import the home page' },
    ]);
  });
});
