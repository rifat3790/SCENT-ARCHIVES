/* ==========================================================================
   Scent Archives — Motion core
   Smooth scroll (Lenis + GSAP ticker), scroll helpers, custom cursor,
   magnetic elements, editor lifecycle. Exposes window.SA.
   ========================================================================== */
(() => {
  const cfg = window.SA_CONFIG || {};
  const html = document.documentElement;
  const designMode = !!(window.Shopify && window.Shopify.designMode);
  const hasGsap = typeof window.gsap !== 'undefined';

  const SA = (window.SA = window.SA || {});
  SA.designMode = designMode;
  SA.reduced = !!cfg.reduced;
  SA.enabled = !!cfg.enabled && hasGsap;
  SA.finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  SA.mqMobile = window.matchMedia('(max-width: 767px)');
  SA.ease = { out: 'expo.out', soft: 'power3.out', inOut: 'power3.inOut', curtain: 'power4.inOut' };

  if (!SA.enabled) html.classList.remove('sa-preload');

  if (hasGsap) {
    const plugins = [window.ScrollTrigger, window.SplitText].filter(Boolean);
    if (plugins.length) gsap.registerPlugin(...plugins);
    gsap.config({ nullTargetWarn: false });
    // Mobile address-bar show/hide must not trigger a full ScrollTrigger refresh (jank).
    if (window.ScrollTrigger) ScrollTrigger.config({ ignoreMobileResize: true, limitCallbacks: true });
  }

  /* ---------------------------------------------------------------- utils */
  SA.ready = (fn) => {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
    else fn();
  };

  SA.fontsReady = (timeout = 1800) =>
    Promise.race([
      document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve(),
      new Promise((r) => setTimeout(r, timeout)),
    ]);

  SA.imageReady = (img, timeout = 2500) => {
    if (!img) return Promise.resolve();
    const done = img.complete && img.naturalWidth
      ? (img.decode ? img.decode().catch(() => {}) : Promise.resolve())
      : new Promise((r) => {
          img.addEventListener('load', r, { once: true });
          img.addEventListener('error', r, { once: true });
        });
    return Promise.race([done, new Promise((r) => setTimeout(r, timeout))]);
  };

  /* ------------------------------------------------ fit lines to width
     [data-sa-fit]: lines keep their manual breaks (nowrap); the font shrinks
     only if a line is wider than its box, so Figma line breaks always hold. */
  const fitOne = (el) => {
    el.style.fontSize = '';
    const box = el.clientWidth;
    const need = el.scrollWidth;
    if (!box || need <= box + 1) return;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    el.style.fontSize = `${Math.floor(fs * (box / need) * 100) / 100}px`;
  };
  SA.fit = (root = document) => root.querySelectorAll('[data-sa-fit]').forEach(fitOne);
  SA.fit();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => SA.fit());
  let fitW = window.innerWidth;
  let fitT;
  window.addEventListener('resize', () => {
    if (window.innerWidth === fitW) return;
    fitW = window.innerWidth;
    clearTimeout(fitT);
    fitT = setTimeout(() => SA.fit(), 120);
  }, { passive: true });

  /* ------------------------------------------------------- smooth scroll */
  const scrollListeners = new Set();
  let lastY = window.scrollY;

  const emitScroll = (y) => {
    const dir = y > lastY ? 1 : y < lastY ? -1 : 0;
    lastY = y;
    scrollListeners.forEach((fn) => fn(y, dir));
  };

  if (SA.enabled && cfg.smooth && !designMode && SA.finePointer && typeof window.Lenis !== 'undefined') {
    const lenis = new Lenis({ lerp: 0.14, wheelMultiplier: 1, smoothWheel: true });
    SA.lenis = lenis;
    lenis.on('scroll', (e) => {
      if (window.ScrollTrigger) ScrollTrigger.update();
      emitScroll(e.scroll);
    });
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);

    // Pause smooth scroll whenever the theme (drawers, popups) or SA locks scrolling.
    const syncLock = () => {
      const body = document.body;
      const locked =
        html.classList.contains('prevent-scroll') ||
        html.classList.contains('sa-lock') ||
        html.classList.contains('m:overflow-hidden') ||
        (body && body.classList.contains('m:overflow-hidden'));
      locked ? lenis.stop() : lenis.start();
    };
    const mo = new MutationObserver(syncLock);
    mo.observe(html, { attributes: true, attributeFilter: ['class'] });
    SA.ready(() => {
      mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
      syncLock();
    });

    // Smooth in-page anchors
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      let target;
      try { target = document.querySelector(id); } catch (_) { return; }
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: 0, duration: 1.4 });
    });
  } else {
    window.addEventListener('scroll', () => emitScroll(window.scrollY), { passive: true });
  }

  SA.onScroll = (fn) => {
    scrollListeners.add(fn);
    return () => scrollListeners.delete(fn);
  };
  SA.scrollTo = (target, opts = {}) => {
    if (SA.lenis) return SA.lenis.scrollTo(target, { duration: 1.4, ...opts });
    const y = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY + (opts.offset || 0);
    window.scrollTo({ top: y, behavior: SA.reduced ? 'auto' : 'smooth' });
  };
  SA.lock = (state) => html.classList.toggle('sa-lock', !!state);

  /* ------------------------------------------------------------- cursor */
  /* ----------------------------------------------- gazelle footsteps trail
     Cloven hoof prints are stamped along the mouse path (alternating left /
     right, turned to the direction of travel) and fade like ink. One canvas,
     drawn only while prints are alive: zero cost when the mouse rests. */
  const initTrail = () => {
    // Needs no GSAP: only respects the setting, reduced motion and the editor.
    // Created whenever ANY mouse-like pointer exists (touch laptops included); touch moves are ignored.
    if (cfg.trail === false || SA.reduced || designMode || document.querySelector('.sa-trail')) return;
    const anyFine = window.matchMedia('(any-pointer: fine)');
    if (!anyFine.matches && !SA.finePointer) return;
    const cv = document.createElement('canvas');
    cv.className = 'sa-trail';
    cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    const ctx = cv.getContext('2d');
    const STEP = 24, SPREAD = 5.2, LIFE = 1500, MAX = 90, FALLBACK = cfg.trailColor || '#AF9667';
    let dpr = 1, vw = 0, vh = 0;
    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      vw = window.innerWidth; vh = window.innerHeight;
      cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
    };
    size();
    window.addEventListener('resize', size, { passive: true });

    // Prints live in VIEWPORT space: they stay where the hoof landed on screen even while
    // the page scrolls (Lenis, pinned sections, drawers), so the trail always follows the mouse.
    const prints = [];
    let last = null, side = 1, raf = 0, colorEl = null, color = FALLBACK;

    const half = (dir) => {
      // One toe of the cloven hoof: rounded heel, tapering tip pointing forward (-y).
      ctx.beginPath();
      ctx.moveTo(dir * 0.5, -4.4);
      ctx.bezierCurveTo(dir * 2.6, -3.2, dir * 3.1, 1.2, dir * 2.4, 3.3);
      ctx.bezierCurveTo(dir * 1.8, 4.6, dir * 0.4, 4.4, dir * 0.3, 2.8);
      ctx.bezierCurveTo(dir * 0.2, 0.6, dir * 0.1, -2.6, dir * 0.5, -4.4);
      ctx.fill();
    };

    const draw = (now) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      for (let i = prints.length - 1; i >= 0; i--) {
        const p = prints[i];
        const age = now - p.t;
        if (age > LIFE) { prints.splice(i, 1); continue; }
        if (age <= 0) continue; // staggered prints not landed yet
        const k = age / LIFE;
        const pop = Math.min(1, age / 160);
        const scale = 0.55 + 0.45 * (1 - Math.pow(1 - pop, 3)) + (age < 160 ? 0.12 * Math.sin(pop * Math.PI) : 0);
        const alpha = Math.max(0, Math.min(1, pop * (k < 0.35 ? 1 : 1 - Math.pow((k - 0.35) / 0.65, 1.6))));
        ctx.setTransform(dpr, 0, 0, dpr, p.x * dpr, p.y * dpr);
        ctx.fillStyle = p.c;
        // ink bloom when the hoof lands
        if (age < 360) {
          const r = age / 360;
          ctx.globalAlpha = 0.3 * (1 - r);
          ctx.strokeStyle = p.c;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.arc(0, 0, 4 + (1 - Math.pow(1 - r, 3)) * 10, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.rotate(p.a);
        ctx.scale(scale * 1.25, scale * 1.25);
        ctx.globalAlpha = alpha * 0.95;
        half(-1);
        half(1);
      }
      ctx.globalAlpha = 1;
    };
    const frame = () => {
      raf = 0;
      try { draw(performance.now()); } catch (err) { prints.length = 0; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); }
      // always reschedule while prints are alive: one bad frame can never kill the trail
      if (prints.length) raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

    const pickColor = (target) => {
      if (target === colorEl) return color;
      colorEl = target;
      const host = target && target.closest ? target.closest('[data-sa-trail]') : null;
      const c = host && host.getAttribute('data-sa-trail');
      color = c && c !== 'rgba(0,0,0,0)' ? c : FALLBACK;
      return color;
    };

    const onMove = (e) => {
      if (e.pointerType === 'touch') return;
      // keep the canvas on top of anything appended later (drawers, popups)
      if (cv.nextElementSibling) document.body.appendChild(cv);
      const x = e.clientX, y = e.clientY;
      if (!last) { last = { x, y }; return; }
      const dx = x - last.x, dy = y - last.y;
      let dist = Math.hypot(dx, dy);
      if (dist > 400) { last = { x, y }; return; } // pointer jumped (re-entered window)
      if (dist < STEP) return;
      const c = pickColor(e.target);
      const ux = dx / dist, uy = dy / dist;
      const a = Math.atan2(dy, dx) + Math.PI / 2;
      const now = performance.now();
      let n = 0;
      while (dist >= STEP) {
        last.x += ux * STEP; last.y += uy * STEP; dist -= STEP;
        prints.push({ x: last.x - uy * SPREAD * side, y: last.y + ux * SPREAD * side, a, c, t: now + n * 16 });
        side = -side; n++;
      }
      if (prints.length > MAX) prints.splice(0, prints.length - MAX);
      kick();
    };
    // window + capture: fires before any element can stop it; mousemove is a fallback for old engines
    if ('PointerEvent' in window) window.addEventListener('pointermove', onMove, { passive: true, capture: true });
    else window.addEventListener('mousemove', onMove, { passive: true, capture: true });
    document.addEventListener('mouseleave', () => { last = null; });
    window.addEventListener('blur', () => { last = null; });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { prints.length = 0; last = null; } });
    window.addEventListener('pageshow', (e) => { if (e.persisted) { prints.length = 0; last = null; raf = 0; kick(); } });
  };

  const initCursor = () => {
    if (!SA.enabled || !cfg.cursor || !SA.finePointer || document.querySelector('.sa-cursor')) return;

    const el = document.createElement('div');
    el.className = 'sa-cursor';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML =
      '<div class="sa-cursor__ring"><div class="sa-cursor__ring-inner"><span class="sa-cursor__label"></span></div></div>' +
      '<div class="sa-cursor__dot"></div>';
    document.body.appendChild(el);
    html.classList.add('sa-has-cursor');

    const ring = el.querySelector('.sa-cursor__ring');
    const dot = el.querySelector('.sa-cursor__dot');
    const label = el.querySelector('.sa-cursor__label');
    gsap.set([ring, dot], { x: -100, y: -100 });
    const ringX = gsap.quickTo(ring, 'x', { duration: 0.18, ease: 'power3.out' });
    const ringY = gsap.quickTo(ring, 'y', { duration: 0.18, ease: 'power3.out' });
    const dotX = gsap.quickSetter(dot, 'x', 'px');
    const dotY = gsap.quickSetter(dot, 'y', 'px');

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      el.classList.add('is-visible');
      ringX(e.clientX); ringY(e.clientY);
      dotX(e.clientX); dotY(e.clientY);
    }, { passive: true });

    document.addEventListener('pointerdown', () => el.classList.add('is-down'));
    document.addEventListener('pointerup', () => el.classList.remove('is-down'));
    document.documentElement.addEventListener('mouseleave', () => el.classList.remove('is-visible'));

    const INTERACTIVE = '[data-cursor], a, button, [role="button"], summary, label, select, input, textarea';
    document.addEventListener('pointerover', (e) => {
      const t = e.target.closest ? e.target.closest(INTERACTIVE) : null;
      el.classList.remove('is-link', 'is-label', 'is-text');
      if (!t) return;
      const mode = t.getAttribute('data-cursor');
      const text = t.getAttribute('data-cursor-text');
      if (mode === 'hide') { el.classList.add('is-text'); return; }
      if (text) {
        label.textContent = text;
        el.classList.add('is-label');
        return;
      }
      if (t.matches('input:not([type="submit"]):not([type="button"]):not([type="checkbox"]):not([type="radio"]), textarea, select')) {
        el.classList.add('is-text');
        return;
      }
      el.classList.add('is-link');
    });
  };

  /* ------------------------------------------------------------ magnetic */
  const bindMagnetic = (root = document) => {
    if (!SA.enabled || !SA.finePointer) return;
    root.querySelectorAll('[data-sa-magnetic]:not([data-sa-magnetic-bound])').forEach((el) => {
      el.setAttribute('data-sa-magnetic-bound', '');
      const strength = parseFloat(el.getAttribute('data-sa-magnetic')) || 0.3;
      const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * strength);
        yTo((e.clientY - (r.top + r.height / 2)) * strength);
      });
      el.addEventListener('pointerleave', () => {
        gsap.to(el, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1, 0.45)' });
      });
    });
  };
  SA.bindMagnetic = bindMagnetic;

  /* ------------------------------------------------- declarative engine
     Attributes (inside any [data-sa-section] element):
       data-sa-script            handwriting mask sweep (script titles)
       data-sa-lines             SplitText masked line rise
       data-sa-fade              fade + rise
       data-sa-reveal            clip-path image reveal; child [data-sa-reveal-inner] de-zooms
       data-sa-parallax="0.08"   scrubbed yPercent drift
       data-sa-line              underline draw (scaleX)
       data-sa-count             count-up of the first number in the text
       data-sa-stagger           children [data-sa-item] stagger in
       data-sa-tilt              3D pointer tilt (desktop)
     Common options: data-delay (s), data-start (ScrollTrigger start).
  ---------------------------------------------------------------------- */
  const contexts = new Map();
  const num = (el, key, def) => {
    const v = parseFloat(el.getAttribute(key));
    return isNaN(v) ? def : v;
  };
  const trig = (el, extra = {}) => ({
    trigger: el.closest('[data-sa-trigger]') || el,
    start: el.getAttribute('data-start') || 'top 90%',
    once: true,
    ...extra,
  });

  const buildSection = (section) => {
    const $ = (s) => Array.from(section.querySelectorAll(s));

    $('[data-sa-script]').forEach((el) => {
      gsap.set(el, { '--p': '0%', filter: 'blur(8px)', yPercent: 8 });
      const d = num(el, 'data-delay', 0);
      const tl = gsap.timeline({ scrollTrigger: trig(el), delay: d });
      tl.to(el, { '--p': '130%', duration: 1.4, ease: 'power2.inOut' }, 0)
        .to(el, { filter: 'blur(0px)', yPercent: 0, duration: 1.2, ease: 'expo.out', clearProps: 'filter,transform' }, 0)
        .call(() => el.classList.add('is-written'));
    });

    $('[data-sa-fade]').forEach((el) => {
      gsap.set(el, { opacity: 0, y: num(el, 'data-y', 28) });
      gsap.to(el, {
        opacity: 1, y: 0, duration: 0.9, ease: 'expo.out', delay: num(el, 'data-delay', 0),
        clearProps: 'transform', scrollTrigger: trig(el),
      });
    });

    $('[data-sa-stagger]').forEach((parent) => {
      const items = parent.querySelectorAll('[data-sa-item]');
      if (!items.length) return;
      gsap.set(items, { opacity: 0, y: num(parent, 'data-y', 18) });
      gsap.to(items, {
        opacity: 1, y: 0, duration: 0.8, ease: 'expo.out', clearProps: 'transform',
        stagger: num(parent, 'data-stagger', 0.08), delay: num(parent, 'data-delay', 0),
        scrollTrigger: trig(parent),
      });
    });

    $('[data-sa-line]').forEach((el) => {
      gsap.set(el, { scaleX: 0, transformOrigin: 'left center' });
      gsap.to(el, {
        scaleX: 1, duration: 0.9, ease: 'expo.inOut', delay: num(el, 'data-delay', 0),
        clearProps: 'transform', scrollTrigger: trig(el),
      });
    });

    $('[data-sa-reveal]').forEach((el) => {
      const inner = el.querySelector('[data-sa-reveal-inner]');
      const d = num(el, 'data-delay', 0);
      gsap.set(el, { clipPath: 'inset(100% 0% 0% 0%)' });
      if (inner) gsap.set(inner, { scale: 1.28 });
      const tl = gsap.timeline({ scrollTrigger: trig(el), delay: d });
      tl.to(el, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'expo.inOut', clearProps: 'clipPath' }, 0);
      if (inner) tl.to(inner, { scale: 1, duration: 1.5, ease: 'expo.out' }, 0.1);
    });

    // Scroll-linked transforms only with a mouse/trackpad (touch scroll is native and would outrun them).
    if (SA.finePointer) $('[data-sa-parallax]').forEach((el) => {
      const amt = num(el, 'data-sa-parallax', 0.08) * 100;
      gsap.fromTo(el, { yPercent: -amt }, {
        yPercent: amt, ease: 'none',
        scrollTrigger: { trigger: el.parentElement || el, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });

    $('[data-sa-count]').forEach((el) => {
      const text = el.textContent;
      const m = text.match(/(\d[\d,]*\.?\d*)/);
      if (!m) return;
      const target = parseFloat(m[1].replace(/,/g, ''));
      const decimals = (m[1].split('.')[1] || '').length;
      const pre = text.slice(0, m.index);
      const post = text.slice(m.index + m[1].length);
      const o = { v: 0 };
      el.textContent = pre + (0).toFixed(decimals) + post;
      gsap.to(o, {
        v: target, duration: 1.2, ease: 'power3.out', delay: num(el, 'data-delay', 0),
        scrollTrigger: trig(el),
        onUpdate: () => {
          const v = o.v.toFixed(decimals);
          el.textContent = pre + (m[1].includes(',') ? Number(v).toLocaleString('en-US', { minimumFractionDigits: decimals }) : v) + post;
        },
        onComplete: () => { el.textContent = text; },
      });
    });

    if (SA.finePointer) {
      $('[data-sa-tilt]').forEach((el) => {
        const max = num(el, 'data-max', 6);
        gsap.set(el, { transformPerspective: 1200, transformStyle: 'preserve-3d' });
        const rx = gsap.quickTo(el, 'rotationX', { duration: 0.9, ease: 'power3.out' });
        const ry = gsap.quickTo(el, 'rotationY', { duration: 0.9, ease: 'power3.out' });
        const glare = el.querySelector('[data-sa-glare]');
        el.addEventListener('pointermove', (e) => {
          const r = el.getBoundingClientRect();
          const nx = (e.clientX - r.left) / r.width - 0.5;
          const ny = (e.clientY - r.top) / r.height - 0.5;
          rx(-ny * max); ry(nx * max);
          if (glare) gsap.to(glare, { opacity: 1, '--gx': `${(nx + 0.5) * 100}%`, '--gy': `${(ny + 0.5) * 100}%`, duration: 0.6 });
        });
        el.addEventListener('pointerleave', () => {
          rx(0); ry(0);
          if (glare) gsap.to(glare, { opacity: 0, duration: 0.8 });
        });
      });
    }

    // Split-based items wait for fonts so line breaks are final.
    const lineEls = $('[data-sa-lines]');
    if (lineEls.length) {
      gsap.set(lineEls, { opacity: 0 });
      SA.fontsReady(700).then(() => {
        const ctx = contexts.get(section);
        if (!ctx) return;
        ctx.add(() => {
          lineEls.forEach((el) => {
            if (!window.SplitText) { gsap.to(el, { opacity: 1, duration: 1, scrollTrigger: trig(el) }); return; }
            const split = SplitText.create(el, { type: 'lines', mask: 'lines' });
            gsap.set(el, { opacity: 1 });
            gsap.set(split.lines, { yPercent: 110 });
            gsap.to(split.lines, {
              yPercent: 0, duration: 1, ease: 'expo.out',
              stagger: num(el, 'data-stagger', 0.08), delay: num(el, 'data-delay', 0),
              scrollTrigger: trig(el),
              onComplete: () => split.revert(),
            });
          });
          if (window.ScrollTrigger) ScrollTrigger.refresh();
        });
      });
    }
  };

  SA.initSection = (section) => {
    if (!SA.enabled || !section) return;
    SA.destroySection(section);
    const ctx = gsap.context(() => {}, section);
    contexts.set(section, ctx);
    ctx.add(() => buildSection(section));
  };
  SA.destroySection = (section) => {
    const ctx = contexts.get(section);
    if (ctx) { ctx.revert(); contexts.delete(section); }
  };
  const initAll = (root = document) => {
    root.querySelectorAll('[data-sa-section]').forEach((s) => SA.initSection(s));
  };

  /* --------------------------------------------------------- lifecycle */
  SA.refresh = () => { if (window.ScrollTrigger) ScrollTrigger.refresh(); };

  // DOM is fully parsed when this deferred script runs.
  if (SA.enabled) initAll();

  const releasePreload = () => requestAnimationFrame(() => html.classList.remove('sa-preload'));
  if (document.readyState === 'complete') releasePreload();
  else document.addEventListener('DOMContentLoaded', releasePreload, { once: true });

  SA.ready(() => {
    try { initTrail(); } catch (e) { /* never block the rest */ }
    initCursor();
    bindMagnetic();
  });

  window.addEventListener('load', () => SA.refresh());
  document.addEventListener('page:loaded', () => SA.refresh());

  if (designMode) {
    document.addEventListener('shopify:section:load', (e) => {
      SA.fit(e.target);
      initAll(e.target);
      bindMagnetic(e.target);
      requestAnimationFrame(SA.refresh);
    });
    document.addEventListener('shopify:section:unload', (e) => {
      e.target.querySelectorAll('[data-sa-section]').forEach((s) => SA.destroySection(s));
      requestAnimationFrame(SA.refresh);
    });
    document.addEventListener('shopify:section:reorder', () => requestAnimationFrame(SA.refresh));
  }
})();
