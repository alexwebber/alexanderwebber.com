// The timeline's script (contracts/timeline-ui.md; data-model.md *State*; T054, T073, T074). No
// library; the whole script's budget is 10 KB gzip by the end of slice 4. Without it the page reads as
// linked sections in order, with the landscape picture from 1024 px; with it, one level of the
// timeline shows at a time, routed on the hash:
//
//   #cv                          the overview (from 1024 px: the swimlanes, nothing beneath)
//   #theme-<id>, #roles, #threads, #thread-<id>, #next          a list
//   #change-<id>, #role-<id>, #next-<id>                        a card
//   #change-<id>-in-<thread>     a change reached through its thread (never written as an href)
//
// The drill (below 1024 px): the back control, the browser's back button and Escape each go up one
// level: a change's theme list (or its thread, inside one), #roles for a role, #next for a next item,
// #cv for a list. Going in, focus moves to the new level's heading; coming back out, it returns to the
// tile or row that led in. Back and Escape use history.back() only when this script pushed the
// current entry from that parent; otherwise they replace the entry, so a card opened from a shared
// link never leaves the page. Previous and next replace the entry, so back still goes up a level. A
// hash that isn't the timeline's (#main, #value-<id>) is left to the browser. A timeline-shaped hash
// with an unknown id shows the overview.
//
// The landscape form (from 1024 px; FR-011 to FR-013): a mark is a link to its card's address, so
// activating it opens the card in a modal dialog over the picture, focus on the card's heading, the
// page left where it was (owner, 9 Dec 2026, T117: beneath the picture, it opened out of sight). The
// trail and the levels move into the dialog while it's open and back after. Its close button, the
// trail, Escape and the browser's back button close it back to the picture, focus on the card's mark;
// previous and next swap the card in place. "Follow this thread" closes the card and lights the
// thread's marks, dimming the rest, until "Done" or Escape; "Zoom to these years" on a role's card
// closes it and zooms the picture to the role's years until "Whole career" or Escape: each changes
// the picture with the picture in view. A link out of the timeline (a value story) closes it first.
// Escape steps out one
// thing at a time: an open card, then a followed thread, then a zoom. The picture is one stop for
// Tab: it enters at the first item; left and right move in time along a lane, up and down between
// lanes, Home and End to a lane's ends, Enter opens. The thread and the zoom are kept in memory only.
// Every position comes from the build (each zoom is a layer of its own): nothing is measured here.
//
// Motion (FR-015 to FR-017; research.md R10; the CSS is styles/cv.css *Motion*): the page is built
// finished, so this only starts movement. The first time the shown form (the picture, or the phone's
// tiles) is well in view, and only from the overview, the timeline draws itself once: a sweep through
// the years on the landscape form, the strips growing on the phone. A mouse press, a tap, a key press or
// scrolling it out of view shows the finished picture at once. A wheel or a touch pan doesn't skip it:
// that's the reader scrolling to it, and it would flash and vanish. Level changes slide, cards rise,
// zooms fade. With reduced motion the script starts none of it.
//
// Also: the contact block's email in words becomes a mailto: link (owner decision 4).
// Nothing is stored and nothing is sent.

interface Route {
  /** The hash, with '#'. */
  hash: string;
  /** The level's element (.cv-level). */
  level: HTMLElement;
  /** The level's heading (the anchor's element). */
  heading: HTMLElement;
  /** A card shown inside its thread: the thread list's anchor id. */
  thread?: string;
}

const OVERVIEW = '#cv';
const SHAPE = /^#(cv|roles|threads|next|(theme|thread|change|role|next)-.+)$/;
const ARROWS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
/** Reduced motion: checked at each moment, so a change in the system setting holds at once. */
const still = matchMedia('(prefers-reduced-motion: reduce)');

const section = document.querySelector<HTMLElement>('[data-cv-timeline]');
if (section) start(section);
enhanceEmail();

function enhanceEmail(): void {
  const email = document.querySelector<HTMLElement>('[data-cv-field="email"]');
  const { user, domain } = email?.dataset ?? {};
  if (!email || !user || !domain) return;
  const link = document.createElement('a');
  link.href = `mailto:${user}@${domain}`;
  link.textContent = `${user}@${domain}`;
  email.replaceChildren(link);
}

function start(root: HTMLElement): void {
  const byId = (id: string) => {
    const el = document.getElementById(id);
    return el && root.contains(el) ? el : null;
  };
  const overview = root.querySelector<HTMLElement>('.cv-overview')!;
  const sectionHeading = byId('cv-heading')!;
  const crumbs = root.querySelector<HTMLElement>('[data-crumbs]')!;
  const trail = crumbs.querySelector<HTMLElement>('[data-trail]')!;
  const back = crumbs.querySelector<HTMLButtonElement>('[data-back]')!;
  const wide = matchMedia('(min-width: 64rem)');
  /** Printing: every level prints in order in the page, so the dialog closes while it lasts. */
  const printing = matchMedia('print');
  const picture = root.querySelector<SVGSVGElement>('[data-swimlanes]');
  /** The landscape form is showing. */
  let printNow = false;
  const landscape = () => wide.matches && !printing.matches && !printNow && picture !== null;
  const dialog = root.querySelector<HTMLDialogElement>('[data-card-dialog]');
  const levels = root.querySelector<HTMLElement>('.cv-levels')!;
  /** Where the trail and the levels go back to when the dialog closes. */
  const home = document.createComment('cv-levels');
  crumbs.before(home);

  // Links that read differently once the script runs: a change in a thread opens inside it.
  for (const link of root.querySelectorAll<HTMLAnchorElement>('a[data-to]')) link.setAttribute('href', link.dataset.to!);

  /** The route for a hash, undefined when it isn't the timeline's, the overview when its id is unknown. */
  function route(hash: string): Route | undefined {
    if (hash === '' || hash === OVERVIEW) return { hash: OVERVIEW, level: overview, heading: sectionHeading };
    if (!SHAPE.test(hash)) return undefined;
    const id = decodeURIComponent(hash.slice(1));
    const own = byId(id);
    if (own?.closest('.cv-level') && own.matches('h3')) return { hash, level: own.closest<HTMLElement>('.cv-level')!, heading: own };
    // #change-<id>-in-<thread>: try each "-in-" split until a card in that thread is found.
    for (let at = id.indexOf('-in-'); at !== -1; at = id.indexOf('-in-', at + 1)) {
      const card = byId(id.slice(0, at));
      const thread = `thread-${id.slice(at + 4)}`;
      const level = card?.closest<HTMLElement>('.cv-card');
      if (card && level?.dataset.thread === thread) return { hash, level, heading: card, thread };
    }
    return { hash: OVERVIEW, level: overview, heading: sectionHeading };
  }

  const isCard = (r: Route) => r.level.classList.contains('cv-card');

  /** The parent level's hash: on the landscape form a card's is the picture. */
  function parentOf(r: Route): string | undefined {
    if (r.hash === OVERVIEW) return undefined;
    if (landscape() && isCard(r)) return OVERVIEW;
    if (r.thread) return `#${r.thread}`;
    const parent = r.level.dataset.parent;
    if (parent) return `#${parent}`;
    return r.heading.id.startsWith('thread-') ? '#threads' : OVERVIEW;
  }

  const name = (r: Route) => (r.hash === OVERVIEW ? 'Themes' : (r.heading.textContent ?? '').trim());

  function fillCrumbs(r: Route): void {
    crumbs.hidden = r.hash === OVERVIEW;
    if (crumbs.hidden) return;
    const chain: Route[] = [];
    for (let at: Route | undefined = r; at; ) {
      chain.unshift(at);
      const up = parentOf(at);
      at = up ? route(up) : undefined;
    }
    trail.replaceChildren(
      ...chain.map((step, i) => {
        const li = document.createElement('li');
        if (i === chain.length - 1) {
          const here = document.createElement('span');
          here.setAttribute('aria-current', 'page');
          here.textContent = name(step);
          li.append(here);
        } else {
          const link = document.createElement('a');
          link.href = step.hash;
          link.textContent = name(step);
          li.append(link);
        }
        return li;
      }),
    );
    back.setAttribute('aria-label', `Back to ${name(chain.at(-2)!)}`);
  }

  // --- The picture's marks: the shown layer's, then the next column's ---------------------------------

  const threadBar = root.querySelector<HTMLElement>('[data-thread-bar]');
  const threadName = root.querySelector<HTMLElement>('[data-thread-name]');
  const zoomBar = root.querySelector<HTMLElement>('[data-zoom-bar]');

  /** The lanes of marks a reader can reach now, each in time order. */
  function lanes(): SVGAElement[][] {
    if (!picture) return [];
    const groups = [...picture.querySelectorAll<SVGGElement>('.cv-sw-layer.is-shown .cv-sw-marks, .cv-sw-next')];
    const from = (a: SVGAElement) => Number(a.dataset.from ?? 0);
    return groups.map((g) => [...g.querySelectorAll<SVGAElement>(':scope > a.cv-sw-mark')].sort((a, b) => from(a) - from(b))).filter((lane) => lane.length > 0);
  }

  /** The one mark in the Tab order. */
  function rove(to: SVGAElement | undefined): void {
    if (!picture) return;
    for (const mark of picture.querySelectorAll<SVGAElement>('a.cv-sw-mark')) mark.setAttribute('tabindex', mark === to ? '0' : '-1');
  }

  /** The shown mark of a card's item (by its heading's id), if the picture has one. */
  const markOf = (id: string) => picture?.querySelector<SVGAElement>(`.cv-sw-layer.is-shown a[href="#${CSS.escape(id)}"], .cv-sw-next a[href="#${CSS.escape(id)}"]`) ?? undefined;

  /** Where Tab enters the picture: the mark it left from, if it's still shown, else the first. */
  function resetRove(prefer?: SVGAElement): void {
    const all = lanes().flat();
    rove(prefer && all.includes(prefer) ? prefer : all[0]);
  }

  /** Swapping layers: focus on a hidden mark moves to the same item's mark, or the first. */
  function keepFocus(): void {
    const active = document.activeElement;
    if (!picture || !(active instanceof SVGAElement) || !picture.contains(active) || active.getClientRects().length > 0) return;
    const same = markOf((active.getAttribute('href') ?? '').slice(1)) ?? lanes()[0]?.[0];
    if (same) {
      rove(same);
      same.focus({ preventScroll: true });
    }
  }

  let thread: string | undefined;
  let zoomed = '';

  function follow(id: string | undefined): void {
    if (!picture || id === thread) return;
    thread = id;
    picture.classList.toggle('is-following', Boolean(id));
    for (const mark of picture.querySelectorAll<SVGAElement>('a.cv-sw-mark')) mark.classList.toggle('is-lit', Boolean(id) && mark.dataset.thread === id);
    if (threadBar && threadName) {
      threadBar.hidden = !id;
      threadName.textContent = id ? `Thread: ${(byId(id)?.textContent ?? '').trim()}` : '';
    }
  }

  function zoom(role: string): void {
    if (!picture) return;
    const prefer = document.activeElement instanceof SVGAElement ? (document.activeElement.getAttribute('href') ?? '') : '';
    zoomed = role;
    if (!still.matches) root.dataset.cvZoomed = '';
    for (const layer of picture.querySelectorAll<SVGGElement>('.cv-sw-layer, .cv-sw-gridlayer')) layer.classList.toggle('is-shown', layer.dataset.zoom === role);
    if (zoomBar) zoomBar.hidden = !role;
    keepFocus();
    resetRove(markOf(prefer.slice(1)) ?? (current && isCard(current) ? markOf(current.heading.id) : undefined));
  }

  /** After a bar's control hides itself: focus the open card's heading, else the picture. */
  function refocus(): void {
    const target = current && current.hash !== OVERVIEW ? current.heading : (lanes().flat().find((m) => m.getAttribute('tabindex') === '0') ?? sectionHeading);
    target.focus({ preventScroll: true });
  }

  let current: Route | undefined;
  let slid: ReturnType<typeof setTimeout> | undefined;

  /** On the landscape form, any level but the picture shows in the dialog; otherwise in the page. */
  function place(r: Route): void {
    if (!dialog) return;
    if (landscape() && r.hash !== OVERVIEW) {
      if (!dialog.open) {
        dialog.append(crumbs, levels);
        dialog.showModal();
      }
      dialog.setAttribute('aria-labelledby', r.heading.id);
      levels.scrollTop = 0;
      return;
    }
    if (dialog.open) dialog.close();
    if (levels.parentElement === dialog) home.after(crumbs, levels);
  }

  /** Shows a level; returns where focus went, if it moved. `dir` says which way it slides in (by default
   *  out when going up to the level's parent, else in). */
  function show(r: Route, from: Route | undefined, dir?: 'in' | 'out'): HTMLElement | SVGAElement | undefined {
    if (from && from.hash !== r.hash && !still.matches) {
      // The slide's marker, and with it the levels' sideways clip, goes once the slide (0.3 s at most) is over.
      root.dataset.cvDir = dir ?? (parentOf(from) === r.hash ? 'out' : 'in');
      clearTimeout(slid);
      slid = setTimeout(() => delete root.dataset.cvDir, 400);
    }
    for (const level of root.querySelectorAll<HTMLElement>('.cv-level.is-current')) level.classList.remove('is-current');
    r.level.classList.add('is-current');
    if (isCard(r)) {
      const inThread = Boolean(r.thread);
      for (const el of r.level.querySelectorAll<HTMLElement>('[data-thread-only]')) el.hidden = !inThread;
      for (const el of r.level.querySelectorAll<HTMLElement>('[data-home-only]')) el.hidden = inThread;
    }
    if (picture) {
      for (const mark of picture.querySelectorAll('a.cv-sw-mark.is-current')) mark.classList.remove('is-current');
      if (isCard(r)) for (const mark of picture.querySelectorAll(`a.cv-sw-mark[href="#${CSS.escape(r.heading.id)}"]`)) mark.classList.add('is-current');
      if (landscape() && r.thread) follow(r.thread);
    }
    fillCrumbs(r);
    current = r;
    place(r);
    if (!from || from.hash === r.hash) return undefined;
    // Coming back out: focus the tile or row that leads to where we were, or on the landscape form
    // the mark of the card that closed.
    if (parentOf(from) === r.hash) {
      const into =
        landscape() && r.hash === OVERVIEW
          ? markOf(from.heading.id)
          : [...r.level.querySelectorAll<HTMLAnchorElement>('a[href]')].find((a) => a.getAttribute('href') === from.hash);
      if (into) {
        if (into instanceof SVGAElement) rove(into);
        into.focus({ preventScroll: true });
        into.scrollIntoView({ block: landscape() ? 'nearest' : 'center' });
        return into;
      }
    }
    r.heading.focus({ preventScroll: true });
    reveal(r);
    return r.heading;
  }

  /** Scrolls a level into view on the drill: the section's top. On the landscape form a level shows in
   *  the dialog, and the page stays where it was. */
  function reveal(r: Route): void {
    if (landscape() && r.hash !== OVERVIEW) return;
    const top = root.getBoundingClientRect().top;
    if (top < 0) root.scrollIntoView({ block: 'start' });
    else if (r.heading.getBoundingClientRect().bottom > window.innerHeight) r.heading.scrollIntoView({ block: 'nearest' });
  }

  /** Goes to a timeline hash: pushed from here, or replacing this entry (previous and next). */
  function go(hash: string, replace: boolean, dir?: 'in' | 'out'): void {
    const from = current;
    if (replace) history.replaceState({ cvFrom: history.state?.cvFrom ?? null }, '', hash);
    else history.pushState({ cvFrom: from?.hash ?? OVERVIEW }, '', hash);
    const r = route(hash);
    if (r) show(r, from, dir);
  }

  function up(): void {
    if (!current) return;
    const parent = parentOf(current);
    if (!parent) return;
    if (history.state?.cvFrom === parent) {
      history.back();
      return;
    }
    const from = current;
    history.replaceState({ cvFrom: null }, '', parent);
    show(route(parent)!, from);
  }

  root.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = event.target as Element;
    const control = target.closest?.('button');
    if (control && root.contains(control)) {
      if (control.matches('[data-zoom-to]')) {
        // Closes the card first, so the zoom happens in view.
        if (dialog?.open) up();
        zoom(control.getAttribute('data-zoom-to')!);
      } else if (control.matches('[data-dialog-close]')) up();
      else if (control.matches('[data-zoom-out]')) {
        zoom('');
        refocus();
      } else if (control.matches('[data-thread-done]')) {
        follow(undefined);
        refocus();
      }
      return;
    }
    const link = target.closest?.('a[href^="#"]');
    if (!link || !root.contains(link)) return;
    const hash = link.getAttribute('href')!;
    if (dialog?.open && link.closest('.cv-follow')) {
      // Landscape: the thread lights up in the picture, with the card closed.
      event.preventDefault();
      const lit = current?.level.dataset.thread;
      up();
      follow(lit);
      return;
    }
    if (!route(hash)) {
      // A link out of the timeline (a value story): close the dialog, then let the browser follow it.
      if (dialog?.open) {
        const from = current;
        history.replaceState({ cvFrom: null }, '', OVERVIEW);
        show(route(OVERVIEW)!, from);
      }
      return;
    }
    event.preventDefault();
    const step = link.hasAttribute('data-step');
    go(hash, step, step && !link.classList.contains('cv-step-next') ? 'out' : undefined);
  });
  back.addEventListener('click', up);
  // Escape in the dialog is its cancel: one step up, as on the page. A close this script didn't make
  // (the browser closing it without a cancel) still steps up, so the address and the dialog agree.
  dialog?.addEventListener('cancel', (event) => {
    event.preventDefault();
    up();
  });
  // (The close event comes a task later, so it reads the state, not a flag: after place() closed it,
  // the current level is the picture, or the form isn't the landscape one any more.)
  dialog?.addEventListener('close', () => {
    if (dialog.open) return;
    if (levels.parentElement === dialog) home.after(crumbs, levels);
    if (current && current.hash !== OVERVIEW && landscape()) up();
  });
  for (const query of [wide, printing]) query.addEventListener('change', () => current && place(current));
  // A real print sends these around it, perhaps before the print query matches: the dialog closes
  // first and reopens after.
  for (const [type, now] of [['beforeprint', true], ['afterprint', false]] as const) {
    addEventListener(type, () => {
      printNow = now;
      if (current) place(current);
    });
  }
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || event.defaultPrevented || !current || dialog?.open) return;
    const active = document.activeElement;
    if (active && active !== document.body && !root.contains(active)) return;
    if (current.hash !== OVERVIEW) {
      event.preventDefault();
      up();
    } else if (landscape() && thread) {
      event.preventDefault();
      follow(undefined);
    } else if (landscape() && zoomed) {
      event.preventDefault();
      zoom('');
    }
  });

  // The picture's keys: one Tab stop, arrows within and between lanes.
  picture?.addEventListener('keydown', (event) => {
    const mark = (event.target as Element).closest?.('a.cv-sw-mark');
    if (!ARROWS.includes(event.key) || !(mark instanceof SVGAElement) || event.altKey || event.ctrlKey || event.metaKey) return;
    const all = lanes();
    const li = all.findIndex((lane) => lane.includes(mark));
    if (li === -1) return;
    const lane = all[li]!;
    const at = lane.indexOf(mark);
    const x = Number(mark.dataset.from ?? 0);
    const nearest = (other: SVGAElement[]) => other.reduce((best, m) => (Math.abs(Number(m.dataset.from ?? 0) - x) < Math.abs(Number(best.dataset.from ?? 0) - x) ? m : best));
    const to =
      event.key === 'ArrowLeft' ? lane[at - 1]
      : event.key === 'ArrowRight' ? lane[at + 1]
      : event.key === 'Home' ? lane[0]
      : event.key === 'End' ? lane.at(-1)
      : event.key === 'ArrowUp' ? (all[li - 1] && nearest(all[li - 1]!))
      : all[li + 1] && nearest(all[li + 1]!);
    event.preventDefault();
    if (!to) return;
    rove(to);
    to.focus();
  });
  picture?.addEventListener('focusin', (event) => {
    const mark = (event.target as Element).closest?.('a.cv-sw-mark');
    if (mark instanceof SVGAElement) rove(mark);
  });

  // On the browser's back and forward the browser itself then focuses and scrolls to the address's
  // element (a level heading is focusable), after this handler: put focus back where show() put it.
  // Only that move is undone: a key pressed in between (Escape, then Tab at once) has moved focus on
  // from show()'s place, and it stays where the reader took it.
  const onHistory = () => {
    const r = route(location.hash);
    if (!r || r.hash === current?.hash) return;
    const target = show(r, current);
    if (target) {
      setTimeout(() => {
        const active = document.activeElement;
        const browsers = !active || active === document.body || (active.id !== '' && `#${active.id}` === location.hash);
        if (active === target || !browsers) return;
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: target === r.heading || landscape() ? 'nearest' : 'center' });
      });
    }
  };
  window.addEventListener('popstate', onHistory);
  window.addEventListener('hashchange', onHistory);

  resetRove();
  drawIn();
  document.documentElement.classList.add('cv-ready');
  const first = route(location.hash);
  if (first) {
    show(first, undefined);
    if (first.hash !== OVERVIEW || location.hash === OVERVIEW) {
      // The section's top, so the trail and the level's label above its heading are in view too; on
      // the landscape form, the card beneath the picture.
      first.heading.focus({ preventScroll: true });
      if (landscape() && first.hash !== OVERVIEW) reveal(first);
      else root.scrollIntoView({ block: 'start' });
    }
  } else {
    show(route(OVERVIEW)!, undefined);
  }

  /** The draw-in, once per page view (FR-015, FR-016). */
  function drawIn(): void {
    // Watched: the phone's tiles, and the picture's wrapper rather than the picture, whose own sweep
    // (a clip-path) Chrome counts as out of view.
    const tiles = root.querySelector<HTMLElement>('.cv-overview .cv-tiles');
    const wrapper = picture?.closest<HTMLElement>('[data-landscape]');
    if (still.matches || !tiles || !('IntersectionObserver' in window)) return;
    let playing = false;
    const end = () => {
      observer.disconnect();
      removeEventListener('pointerdown', skip, true);
      removeEventListener('pointerup', skip, true);
      removeEventListener('keydown', skip, true);
      root.classList.remove('cv-drawing');
    };
    // A mouse or pen ends it as it's pressed; a finger when it lifts without panning (a pan cancels
    // the pointer instead), so scrolling by touch doesn't count as a tap.
    const skip = (event: Event) => {
      if (event instanceof PointerEvent && (event.type === 'pointerdown') === (event.pointerType === 'touch')) return;
      if (event instanceof KeyboardEvent && event.repeat) return;
      end();
    };
    const observer = new IntersectionObserver(
      (entries) => {
        const shown = landscape() ? wrapper : tiles;
        const entry = entries.filter((e) => e.target === shown).at(-1);
        if (!entry) return;
        if (playing) {
          if (!entry.isIntersecting) end();
          return;
        }
        // Well in view: half of it, or for one taller than the screen, 40% of the screen.
        if (entry.intersectionRect.height < Math.min(entry.boundingClientRect.height / 2, innerHeight * 0.4)) return;
        if (still.matches || current?.hash !== OVERVIEW) return end();
        playing = true;
        root.classList.add('cv-drawing');
        addEventListener('pointerdown', skip, true);
        addEventListener('pointerup', skip, true);
        addEventListener('keydown', skip, true);
        void Promise.allSettled(root.getAnimations({ subtree: true }).map((a) => a.finished)).then(end);
      },
      { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] },
    );
    observer.observe(tiles);
    if (wrapper) observer.observe(wrapper);
  }
}
