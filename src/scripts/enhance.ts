/**
 * Progressive enhancement.
 *
 * Everything here is bound to `astro:page-load`, never `DOMContentLoaded`.
 * With <ClientRouter /> the document is swapped rather than reloaded, so
 * anything wired on DOMContentLoaded works exactly once and then silently dies
 * on the second navigation — which looks like a random intermittent bug.
 *
 * Every feature also degrades: nothing here is required for the page to work.
 */

type Cleanup = () => void;
let cleanups: Cleanup[] = [];

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* -------------------------------------------------------------------------
   Scroll reveals. The markup is authored in its FINAL state; JS arms the
   hidden state only once it is certain it can also un-arm it. That way a
   script error or a blocked bundle leaves the content visible instead of a
   blank page — the standard failure mode of reveal-on-scroll sites.
   ------------------------------------------------------------------------- */
function reveals(): Cleanup {
  const targets = document.querySelectorAll<HTMLElement>('.reveal, .reveal-media, .stagger-line');
  if (!targets.length || !('IntersectionObserver' in window)) return () => {};

  // With reduced motion there is nothing to wait for: never arm the hidden
  // state, so the content is in its final state from the first paint. The
  // preference can also change while the page is open, so keep listening.
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const showAll = () => targets.forEach((el) => el.classList.add('is-visible'));
  if (motion.matches) {
    showAll();
    return () => {};
  }

  document.documentElement.setAttribute('data-reveal-armed', '');
  const onMotion = (e: MediaQueryListEvent) => { if (e.matches) showAll(); };
  motion.addEventListener('change', onMotion);

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target); // reveal once, then stop paying for it
      }
    },
    { rootMargin: '0px 0px -12% 0px', threshold: 0.01 },
  );

  targets.forEach((el) => {
    if (el.style.getPropertyValue('--reveal-delay') === '') {
      const group = el.closest('[data-stagger]');
      if (group) {
        const index = [...group.querySelectorAll('.reveal')].indexOf(el);
        if (index > 0) el.style.setProperty('--reveal-delay', `${index * 70}ms`);
      }
    }
    // Stagger index is per heading, not per page: a global counter would give
    // the last line on the page a 1.3 s delay.
    const lines = el.parentElement?.querySelectorAll(':scope > .stagger-line');
    if (lines?.length) el.style.setProperty('--line-index', String([...lines].indexOf(el)));
    io.observe(el);
  });

  // Safety net. If an observer never fires — an element inside a collapsed
  // container, a browser quirk, a mis-set rootMargin — the content would stay
  // invisible forever. Content is not allowed to depend on an animation
  // succeeding, so anything still hidden after 3 s is simply shown.
  const failsafe = setTimeout(() => {
    targets.forEach((el) => el.classList.add('is-visible'));
  }, 3000);

  return () => {
    clearTimeout(failsafe);
    io.disconnect();
    motion.removeEventListener('change', onMotion);
    document.documentElement.removeAttribute('data-reveal-armed');
  };
}

/* -------------------------------------------------------------------------
   Sticky header: condense past a sentinel, hide on scroll down, show on up.
   Driven by IntersectionObserver + a single rAF-throttled scroll read, never
   by layout queries inside a scroll handler.
   ------------------------------------------------------------------------- */
function header(): Cleanup {
  const el = document.querySelector<HTMLElement>('.site-header');
  const sentinel = document.querySelector('[data-header-sentinel]');
  if (!el) return () => {};

  const disposers: Cleanup[] = [];

  if (sentinel && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      ([entry]) => el.setAttribute('data-condensed', String(!entry.isIntersecting)),
      { rootMargin: '-120px 0px 0px 0px' },
    );
    io.observe(sentinel);
    disposers.push(() => io.disconnect());
  }

  let last = window.scrollY;
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      const menuOpen = document.documentElement.dataset.navOpen === 'true';
      const goingDown = y > last && y > 240;
      el.setAttribute('data-hidden', String(goingDown && !menuOpen));
      last = y;
      ticking = false;
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  disposers.push(() => removeEventListener('scroll', onScroll));

  return () => disposers.forEach((d) => d());
}

/* ------------------------------------------------------------------------- */
function mobileNav(): Cleanup {
  const toggle = document.querySelector<HTMLButtonElement>('[data-nav-toggle]');
  const panel = document.getElementById('mobile-nav');
  if (!toggle || !panel) return () => {};

  const setOpen = (open: boolean) => {
    toggle.setAttribute('aria-expanded', String(open));
    document.documentElement.dataset.navOpen = String(open);
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) {
      panel.hidden = false;
      requestAnimationFrame(() => panel.setAttribute('data-open', 'true'));
    } else {
      panel.setAttribute('data-open', 'false');
      // Wait out the clip-path transition before removing it from the a11y tree.
      setTimeout(() => {
        if (panel.getAttribute('data-open') === 'false') panel.hidden = true;
      }, 400);
    }
  };

  const onClick = () => setOpen(toggle.getAttribute('aria-expanded') !== 'true');
  const onKey = (e: KeyboardEvent) => {
    if (toggle.getAttribute('aria-expanded') !== 'true') return;
    if (e.key === 'Escape') {
      setOpen(false);
      toggle.focus();
      return;
    }
    // Focus stays in the open menu: the toggle and the panel's links form one
    // loop, so Tab cannot wander into the page hidden behind the panel.
    if (e.key === 'Tab') {
      const stops = [toggle, ...panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')];
      const i = stops.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey ? (i <= 0 ? stops.length - 1 : i - 1) : (i === -1 || i === stops.length - 1 ? 0 : i + 1);
      e.preventDefault();
      stops[next].focus();
    }
  };

  toggle.addEventListener('click', onClick);
  addEventListener('keydown', onKey);
  panel.hidden = true;

  return () => {
    toggle.removeEventListener('click', onClick);
    removeEventListener('keydown', onKey);
    document.body.style.overflow = '';
    delete document.documentElement.dataset.navOpen;
  };
}

/* -------------------------------------------------------------------------
   Number count-up. Formatted through Intl so Turkish gets 1.440, not 1,440.
   ------------------------------------------------------------------------- */
function counters(): Cleanup {
  const els = document.querySelectorAll<HTMLElement>('[data-count-to]');
  if (!els.length) return () => {};

  const locale = document.documentElement.lang === 'tr' ? 'tr-TR' : 'en-GB';
  const write = (el: HTMLElement, value: number) => {
    const decimals = Number(el.dataset.countDecimals ?? 0);
    el.textContent = new Intl.NumberFormat(locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value);
  };

  if (reduced() || !('IntersectionObserver' in window)) {
    els.forEach((el) => write(el, Number(el.dataset.countTo)));
    return () => {};
  }

  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target as HTMLElement;
      io.unobserve(el);
      const target = Number(el.dataset.countTo);
      const started = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - started) / 1400);
        write(el, target * (1 - (1 - t) ** 3));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  }, { threshold: 0.4 });

  els.forEach((el) => {
    write(el, 0);
    io.observe(el);
  });
  return () => io.disconnect();
}

/* -------------------------------------------------------------------------
   Gallery. The rail is a CSS scroll-snap strip that already works with no JS
   at all; this adds the arrows, the dot tabs and the live position label.
   ------------------------------------------------------------------------- */
function galleries(): Cleanup {
  const disposers: Cleanup[] = [];

  document.querySelectorAll<HTMLElement>('[data-gallery]').forEach((root) => {
    const rail = root.querySelector<HTMLElement>('[data-gallery-rail]');
    if (!rail) return;

    const slides = [...rail.children] as HTMLElement[];
    const prev = root.querySelector<HTMLButtonElement>('[data-gallery-prev]');
    const next = root.querySelector<HTMLButtonElement>('[data-gallery-next]');
    const dots = [...root.querySelectorAll<HTMLButtonElement>('[data-gallery-dot]')];
    const status = root.querySelector<HTMLElement>('[data-gallery-status]');

    // The component ships the controls `hidden` on the principle that controls
    // which do nothing are worse than none; revealing them unconditionally broke
    // that. With one slide the arrows are dead, and with none the readout said
    // "1 / 0" and the enabled next arrow threw on slides[-1].
    if (slides.length < 2) return;

    root.querySelectorAll<HTMLElement>('[data-gallery-controls]')
      .forEach((c) => c.removeAttribute('hidden'));

    const scrollTo = (index: number) => {
      const clamped = Math.max(0, Math.min(slides.length - 1, index));
      rail.scrollTo({
        left: slides[clamped].offsetLeft - rail.offsetLeft,
        behavior: reduced() ? 'auto' : 'smooth',
      });
    };

    const current = () => {
      const mid = rail.scrollLeft + rail.clientWidth / 2;
      let best = 0;
      let bestDist = Infinity;
      slides.forEach((s, i) => {
        const d = Math.abs(s.offsetLeft - rail.offsetLeft + s.clientWidth / 2 - mid);
        if (d < bestDist) { bestDist = d; best = i; }
      });
      return best;
    };

    const sync = () => {
      const i = current();
      dots.forEach((d, di) => d.setAttribute('aria-selected', String(di === i)));
      if (status) status.textContent = `${i + 1} / ${slides.length}`;
      if (prev) prev.disabled = i === 0;
      if (next) next.disabled = i === slides.length - 1;
    };

    const onPrev = () => scrollTo(current() - 1);
    const onNext = () => scrollTo(current() + 1);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); onPrev(); }
      if (e.key === 'ArrowRight') { e.preventDefault(); onNext(); }
    };

    prev?.addEventListener('click', onPrev);
    next?.addEventListener('click', onNext);
    rail.addEventListener('scroll', sync, { passive: true });
    rail.addEventListener('keydown', onKey);
    dots.forEach((d, i) => d.addEventListener('click', () => scrollTo(i)));
    sync();

    disposers.push(() => {
      prev?.removeEventListener('click', onPrev);
      next?.removeEventListener('click', onNext);
      rail.removeEventListener('scroll', sync);
      rail.removeEventListener('keydown', onKey);
    });
  });

  return () => disposers.forEach((d) => d());
}

/* -------------------------------------------------------------------------
   Rails.

   A rail is a CSS scroll-snap row that works with no JS at all. This adds what
   a swipe cannot say: the position ("3 / 8"), previous / next buttons for the
   widths that show them, and focus handling. The same markup serves the phone
   rail and the desktop grid, so everything here keys off whether the row is
   actually scrollable right now.
   ------------------------------------------------------------------------- */
function rails(): Cleanup {
  const disposers: Cleanup[] = [];

  document.querySelectorAll<HTMLElement>('[data-rail-group]').forEach((group) => {
    const rail = group.querySelector<HTMLElement>('[data-rail]');
    const nav = group.querySelector<HTMLElement>('[data-rail-nav]');
    const prev = group.querySelector<HTMLButtonElement>('[data-rail-prev]');
    const next = group.querySelector<HTMLButtonElement>('[data-rail-next]');
    const count = group.querySelector<HTMLElement>('[data-rail-count]');
    const list = rail?.firstElementChild as HTMLElement | null | undefined;
    if (!rail || !list || !nav || !prev || !next) return;

    /** Cards currently laid out (a card hidden by the cap or the finder has no box). */
    const cards = () => [...list.children].filter(
      (el): el is HTMLElement => el instanceof HTMLElement && el.offsetParent !== null,
    );
    const counted = () => cards().filter((el) => !el.hasAttribute('data-rail-end'));

    /** How far the scroller is padded on its inline edges: the page gutter. */
    const gutter = () => parseFloat(getComputedStyle(rail).paddingInlineStart) || 0;

    const step = () => {
      const first = cards()[0];
      if (!first) return rail.clientWidth * 0.8;
      const gap = parseFloat(getComputedStyle(list).columnGap || '0') || 0;
      return first.getBoundingClientRect().width + gap;
    };

    const head = nav.closest<HTMLElement>('.rail-head');

    const sync = () => {
      head?.toggleAttribute('data-ready', rail.scrollWidth > rail.clientWidth + 4);
      const scrollable = rail.scrollWidth > rail.clientWidth + 4;
      nav.hidden = !scrollable;
      if (!scrollable) return;
      prev.disabled = rail.scrollLeft <= 2;
      next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2;

      if (count) {
        // Position = the last card that is fully in view, so "1 / 8" is what a
        // reader has seen and the peeking card is not yet counted.
        const items = counted();
        const edge = rail.getBoundingClientRect().right + 2;
        let seen = 0;
        items.forEach((el, i) => {
          if (el.getBoundingClientRect().right <= edge) seen = i + 1;
        });
        count.textContent = `${Math.max(1, seen)} / ${items.length}`;
      }
    };

    const go = (dir: number) => rail.scrollBy({
      left: step() * dir,
      behavior: reduced() ? 'auto' : 'smooth',
    });

    // Tabbing to a card that is cut off by the edge must bring all of it in.
    // The browser scrolls it to the nearest edge, which with scroll-snap and
    // the gutter does not always clear it, so the correction is explicit.
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement;
      const card = cards().find((el) => el.contains(target));
      if (!card || rail.scrollWidth <= rail.clientWidth + 4) return;
      const r = rail.getBoundingClientRect();
      const c = card.getBoundingClientRect();
      const pad = gutter();
      let delta = 0;
      if (c.left < r.left + pad) delta = c.left - (r.left + pad);
      else if (c.right > r.right - pad) delta = c.right - (r.right - pad);
      if (Math.abs(delta) > 1) rail.scrollBy({ left: delta, behavior: reduced() ? 'auto' : 'smooth' });
    };

    const onPrev = () => go(-1);
    const onNext = () => go(1);

    prev.addEventListener('click', onPrev);
    next.addEventListener('click', onNext);
    rail.addEventListener('scroll', sync, { passive: true });
    rail.addEventListener('focusin', onFocusIn);

    // Observe the list as well: filtering or a breakpoint change alters what
    // can scroll without ever resizing the scroller itself.
    const ro = 'ResizeObserver' in window ? new ResizeObserver(sync) : null;
    ro?.observe(rail);
    ro?.observe(list);
    sync();

    disposers.push(() => {
      prev.removeEventListener('click', onPrev);
      next.removeEventListener('click', onNext);
      rail.removeEventListener('scroll', sync);
      rail.removeEventListener('focusin', onFocusIn);
      ro?.disconnect();
    });
  });

  return () => disposers.forEach((d) => d());
}

/* -------------------------------------------------------------------------
   Pagers.

   A swiped row that moves a page at a time (home: product groups, after-sale
   cards). CSS does the swipe and the snap with no JS; this adds the dots, the
   arrows and a spoken "2 / 3". A page is the visible width plus one gap. When
   the row fits (desktop), the pager stays hidden.
   ------------------------------------------------------------------------- */
function pagers(): Cleanup {
  const disposers: Cleanup[] = [];
  const tr = document.documentElement.lang === 'tr';

  document.querySelectorAll<HTMLElement>('[data-pager-group]').forEach((group) => {
    const track = group.querySelector<HTMLElement>('[data-pager-track]');
    const pager = group.querySelector<HTMLElement>('[data-pager]');
    const dots = group.querySelector<HTMLElement>('[data-pager-dots]');
    const status = group.querySelector<HTMLElement>('[data-pager-status]');
    const prev = group.querySelector<HTMLButtonElement>('[data-pager-prev]');
    const next = group.querySelector<HTMLButtonElement>('[data-pager-next]');
    if (!track || !pager || !dots || !prev || !next) return;

    const pageW = () => {
      const first = track.firstElementChild as HTMLElement | null;
      const gap = parseFloat(getComputedStyle(track).columnGap || '0') || 0;
      // Single-card rows (after-sale on phones) page by one card.
      if (first && first.getBoundingClientRect().width > track.clientWidth * 0.6) {
        return first.getBoundingClientRect().width + gap;
      }
      return track.clientWidth + gap;
    };

    let pages = 0;
    let last = -1;
    const hasFocusable = !!track.querySelector('a[href], button, input, select, textarea, [tabindex]');
    const sync = () => {
      const scrollable = track.scrollWidth > track.clientWidth + 4;
      pager.hidden = !scrollable;
      // A row of plain text cards has nothing to tab to, so the row itself
      // takes focus while it scrolls (arrow keys then move it).
      if (!hasFocusable) track.toggleAttribute('tabindex', scrollable);
      if (scrollable && !hasFocusable) track.setAttribute('tabindex', '0');
      if (!scrollable) return;
      const w = pageW();
      const n = Math.max(1, Math.round((track.scrollWidth - track.clientWidth) / w) + 1);
      if (n !== pages) {
        pages = n;
        dots.replaceChildren(...Array.from({ length: n }, () => document.createElement('i')));
        last = -1;
      }
      const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
      const cur = atEnd ? n - 1 : Math.min(n - 1, Math.round(track.scrollLeft / w));
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = atEnd;
      if (cur !== last) {
        [...dots.children].forEach((d, i) => d.toggleAttribute('data-on', i === cur));
        if (status && last !== -1) status.textContent = (tr ? 'Sayfa ' : 'Page ') + (cur + 1) + ' / ' + n;
        last = cur;
      }
    };

    const go = (dir: number) => track.scrollBy({ left: pageW() * dir, behavior: reduced() ? 'auto' : 'smooth' });
    const onPrev = () => go(-1);
    const onNext = () => go(1);
    prev.addEventListener('click', onPrev);
    next.addEventListener('click', onNext);
    track.addEventListener('scroll', sync, { passive: true });
    const ro = 'ResizeObserver' in window ? new ResizeObserver(sync) : null;
    ro?.observe(track);
    sync();

    disposers.push(() => {
      prev.removeEventListener('click', onPrev);
      next.removeEventListener('click', onNext);
      track.removeEventListener('scroll', sync);
      ro?.disconnect();
    });
  });

  return () => disposers.forEach((d) => d());
}

/* -------------------------------------------------------------------------
   Hero slider.

   Autoplays because the design calls for a rotating hero, which makes the
   visible pause control mandatory rather than optional (WCAG 2.2.2). It also
   stops on hover, on keyboard focus inside the hero, when the tab is hidden,
   and permanently the moment the user touches any control — once someone has
   taken over, moving the content under them is hostile.
   ------------------------------------------------------------------------- */
function heroSlider(): Cleanup {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  if (!hero) return () => {};

  const slides = [...hero.querySelectorAll<HTMLElement>('[data-hero-slide]')];
  const frames = [...hero.querySelectorAll<HTMLElement>('[data-hero-frame]')];
  const dots = [...hero.querySelectorAll<HTMLButtonElement>('[data-hero-dot]')];
  if (slides.length < 2) return () => {};

  /* The bars are the timer: the active bar fills over --hero-interval (CSS),
     and when its fill animation ends the next slide comes in. Hover and focus
     pause the fill (animation-play-state), so the slide waits with it. Any
     click, swipe or arrow stops the rotation for good, and so does one full
     round: after that the visitor is reading, not watching. */
  let index = 0;
  let shown = 1;
  let stopped = reduced();

  const show = (next: number, dir = 1) => {
    const prev = index;
    index = (next + slides.length) % slides.length;
    if (index === prev && frames[index].dataset.active === 'true') return;
    hero.style.setProperty('--dir', String(dir));

    // Park the incoming frame on the side it enters from, without animating.
    const incoming = frames[index];
    incoming.style.transition = 'none';
    incoming.dataset.state = 'enter';
    void incoming.offsetWidth;
    incoming.style.transition = '';

    frames.forEach((el, i) => {
      el.dataset.active = String(i === index);
      el.dataset.state = i === index ? 'on' : i === prev ? 'leave' : 'off';
    });
    slides.forEach((el, i) => {
      const on = i === index;
      el.dataset.active = String(on);
      el.toggleAttribute('inert', !on);
      if (on) el.removeAttribute('aria-hidden');
      else el.setAttribute('aria-hidden', 'true');
    });
    dots.forEach((d, i) => d.setAttribute('aria-selected', String(i === index)));
  };

  const setStopped = (value: boolean) => {
    stopped = value;
    hero.setAttribute('data-hero-paused', String(value));
  };

  const onFill = (e: AnimationEvent) => {
    if (stopped || e.animationName !== 'hero-fill') return;
    if (shown >= slides.length) { show(0); setStopped(true); return; }
    shown++;
    show(index + 1);
  };

  const onPrev = () => { setStopped(true); show(index - 1, -1); };
  const onNext = () => { setStopped(true); show(index + 1, 1); };
  const onMotion = (e: MediaQueryListEvent) => { if (e.matches) setStopped(true); };

  hero.addEventListener('animationend', onFill);
  hero.querySelector('[data-hero-prev]')?.addEventListener('click', onPrev);
  hero.querySelector('[data-hero-next]')?.addEventListener('click', onNext);
  dots.forEach((d, i) => d.addEventListener('click', () => { setStopped(true); show(i, i < index ? -1 : 1); }));

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  motion.addEventListener('change', onMotion);

  /* --- swipe ---------------------------------------------------------------
     Pointer events cover touch and pen with one path; the gesture is only
     claimed once it is clearly horizontal, so a vertical flick still scrolls. */
  const swipeArea = hero.querySelector<HTMLElement>('.hero__media') ?? hero;
  const SWIPE_MIN = 45;
  const SWIPE_SLOPE = 1.2;
  let startX = 0;
  let startY = 0;
  let tracking = false;

  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') return;
    tracking = true;
    startX = e.clientX;
    startY = e.clientY;
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!tracking) return;
    tracking = false;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < Math.abs(dy) * SWIPE_SLOPE) return;
    setStopped(true);
    show(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  };

  const onPointerCancel = () => { tracking = false; };

  swipeArea.addEventListener('pointerdown', onPointerDown, { passive: true });
  swipeArea.addEventListener('pointerup', onPointerUp, { passive: true });
  swipeArea.addEventListener('pointercancel', onPointerCancel, { passive: true });

  frames.forEach((el, i) => { el.dataset.state = i === 0 ? 'on' : 'off'; });
  const ready = () => hero.removeAttribute('data-wait');
  if (document.readyState === 'complete') ready();
  else window.addEventListener('load', ready, { once: true });
  setStopped(stopped);

  return () => {
    hero.removeEventListener('animationend', onFill);
    motion.removeEventListener('change', onMotion);
    swipeArea.removeEventListener('pointerdown', onPointerDown);
    swipeArea.removeEventListener('pointerup', onPointerUp);
    swipeArea.removeEventListener('pointercancel', onPointerCancel);
  };
}

/* -------------------------------------------------------------------------
   Marquee pause. Ships regardless of prefers-reduced-motion: WCAG 2.2.2 wants
   a control the user can actually see and press.
   ------------------------------------------------------------------------- */
function marquees(): Cleanup {
  const disposers: Cleanup[] = [];
  document.querySelectorAll<HTMLElement>('.marquee').forEach((el) => {
    const btn = el.querySelector<HTMLButtonElement>('[data-marquee-toggle]');
    if (!btn) return;
    const onClick = () => {
      const paused = el.getAttribute('data-paused') === 'true';
      el.setAttribute('data-paused', String(!paused));
      btn.setAttribute('aria-pressed', String(!paused));
    };
    btn.addEventListener('click', onClick);
    disposers.push(() => btn.removeEventListener('click', onClick));
  });
  return () => disposers.forEach((d) => d());
}

/* ------------------------------------------------------------------------- */
function boot() {
  cleanups.forEach((c) => c());
  cleanups = [
    reveals(), header(), mobileNav(), counters(),
    galleries(), marquees(), heroSlider(), rails(), pagers(),
  ];
}

document.addEventListener('astro:page-load', boot);
// Tear down before the swap so observers on the outgoing document are released.
document.addEventListener('astro:before-swap', () => {
  cleanups.forEach((c) => c());
  cleanups = [];
});
