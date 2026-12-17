/* ==========================================================================
   SA · Page hero — curtain reveal, script sweep, SplitText lines, scroll/cursor depth
   ========================================================================== */
if (!customElements.get('sa-page-hero')) {
  class SAPageHero extends HTMLElement {
    connectedCallback() {
      this.SA = window.SA || {};
      const q = (s) => this.querySelector(s);
      this.el = {
        media: q('.sa-ph__media'),
        mediaPar: q('.sa-ph__media-par'),
        mediaScale: q('.sa-ph__media-scale'),
        img: q('.sa-ph__img'),
        content: q('.sa-ph__content'),
        script: q('.sa-ph__script'),
        scriptInner: q('.sa-ph__script-inner'),
        title: q('.sa-ph__title'),
        body: q('.sa-ph__body'),
        eyeRule: q('.sa-ph__eyebrow-rule'),
        eyeText: q('.sa-ph__eyebrow-text'),
      };
      const d = this.dataset;
      this.opts = {
        intro: d.intro !== 'false',
        parallax: d.parallax !== 'false',
        mouseParallax: d.mouseParallax !== 'false',
      };
      this.destroyed = false;
      this.splits = [];
      this.cleanups = [];

      if (this.SA.fit) this.SA.fit(this);
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => { if (!this.destroyed && this.SA.fit) this.SA.fit(this); });
      }

      if (!this.SA.enabled || !window.gsap) {
        this.classList.add('is-static');
        document.dispatchEvent(new CustomEvent('sa:hero-intro'));
        return;
      }

      this.ctx = gsap.context(() => this.setInitial(), this);
      this.boot();
    }

    disconnectedCallback() {
      this.destroyed = true;
      this.cleanups.forEach((fn) => fn && fn());
      this.revertSplits();
      if (this.ctx) this.ctx.revert();
    }

    revertSplits() {
      this.splits.forEach((sp) => sp && sp.revert && sp.revert());
      this.splits = [];
    }

    setInitial() {
      if (!this.opts.intro) return;
      const e = this.el;
      gsap.set(e.media, { opacity: 0, '--cy': '6%', '--cx': '12%' });
      if (e.mediaScale) gsap.set(e.mediaScale, { scale: 1.14 });
      if (e.script) gsap.set(e.script, { opacity: 1 });
      if (e.scriptInner) gsap.set(e.scriptInner, { '--p': '0%', filter: 'blur(8px)', yPercent: 8 });
      if (e.title) gsap.set(e.title, { opacity: 0 });
      if (e.body) gsap.set(e.body, { opacity: 0 });
      if (e.eyeRule) gsap.set(e.eyeRule, { opacity: 1, scaleX: 0, transformOrigin: 'left center' });
      if (e.eyeText) gsap.set(e.eyeText, { opacity: 0, y: 10 });
    }

    async boot() {
      await Promise.all([
        this.SA.fontsReady ? this.SA.fontsReady(700) : Promise.resolve(),
        this.SA.imageReady ? this.SA.imageReady(this.el.img, 1200) : Promise.resolve(),
      ]);
      if (this.destroyed) return;

      if (this.SA.fit) this.SA.fit(this);

      this.ctx.add(() => {
        this.playIntro();
        this.initScroll();
      });
      this.initPointer();
    }

    playIntro() {
      const e = this.el;

      if (!this.opts.intro) {
        this.classList.add('is-static');
        document.dispatchEvent(new CustomEvent('sa:hero-intro'));
        return;
      }

      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });

      // Curtain inset expansion + inner de-zoom (per SA · Page hero spec)
      tl.to(e.media, {
        opacity: 1,
        '--cy': '0%',
        '--cx': '0%',
        duration: 1.4,
        ease: 'expo.inOut',
        clearProps: '--cy,--cx',
      }, 0);

      if (e.mediaScale) {
        tl.to(e.mediaScale, { scale: 1, duration: 1.7, clearProps: 'transform' }, 0.05);
      }

      tl.call(() => document.dispatchEvent(new CustomEvent('sa:hero-intro')), null, 0.25);

      // Script eyebrow handwriting sweep
      if (e.scriptInner) {
        tl.to(e.scriptInner, { '--p': '130%', duration: 1.35, ease: 'power2.inOut' }, 0.2)
          .to(e.scriptInner, { filter: 'blur(0px)', yPercent: 0, duration: 1.15, clearProps: 'filter,transform' }, 0.2)
          .call(() => e.scriptInner.classList.add('is-written'), null, 1.55);
      }

      // Main heading SplitText masked line rise
      if (e.title) {
        if (window.SplitText) {
          const spTitle = SplitText.create(e.title, { type: 'lines', mask: 'lines' });
          this.splits.push(spTitle);
          gsap.set(e.title, { opacity: 1 });
          gsap.set(spTitle.lines, { yPercent: 115 });
          tl.to(spTitle.lines, {
            yPercent: 0,
            duration: 1.05,
            stagger: 0.08,
            onComplete: () => spTitle.revert(),
          }, 0.36);
        } else {
          tl.to(e.title, { opacity: 1, duration: 0.9 }, 0.36);
        }
      }

      // Description SplitText masked lines
      if (e.body) {
        if (window.SplitText) {
          const spBody = SplitText.create(e.body, { type: 'lines', mask: 'lines' });
          this.splits.push(spBody);
          gsap.set(e.body, { opacity: 1 });
          gsap.set(spBody.lines, { yPercent: 110 });
          tl.to(spBody.lines, {
            yPercent: 0,
            duration: 0.95,
            stagger: 0.08,
            onComplete: () => spBody.revert(),
          }, 0.5);
        } else {
          tl.to(e.body, { opacity: 1, duration: 0.85 }, 0.5);
        }
      }

      // Mobile collection eyebrow (left rule draw + label rise)
      if (e.eyeRule) {
        tl.to(e.eyeRule, { scaleX: 1, duration: 0.85, ease: 'expo.inOut', clearProps: 'transform' }, 0.65);
      }
      if (e.eyeText) {
        tl.to(e.eyeText, { opacity: 1, y: 0, duration: 0.8, clearProps: 'transform' }, 0.72);
      }
    }

    initScroll() {
      if (!this.opts.parallax || !window.ScrollTrigger || !this.SA.finePointer) return;
      const e = this.el;
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: this,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
      if (e.mediaPar) tl.to(e.mediaPar, { scale: 1.16, yPercent: 8, ease: 'none', duration: 1 }, 0);
      if (e.content) tl.to(e.content, { yPercent: -16, opacity: 0.2, ease: 'none', duration: 0.9 }, 0);
    }

    initPointer() {
      if (!this.opts.mouseParallax || !this.SA.finePointer || this.destroyed) return;
      const { script, title } = this.el;
      if (!script && !title) return;

      const sx = script ? gsap.quickTo(script, 'x', { duration: 0.85, ease: 'power3.out' }) : () => {};
      const sy = script ? gsap.quickTo(script, 'y', { duration: 0.85, ease: 'power3.out' }) : () => {};
      const tx = title ? gsap.quickTo(title, 'x', { duration: 0.95, ease: 'power3.out' }) : () => {};
      const ty = title ? gsap.quickTo(title, 'y', { duration: 0.95, ease: 'power3.out' }) : () => {};

      let rect = null;
      const onEnter = () => { rect = this.getBoundingClientRect(); };
      const onMove = (ev) => {
        if (!rect) rect = this.getBoundingClientRect();
        const nx = (ev.clientX - rect.left) / rect.width - 0.5;
        const ny = (ev.clientY - rect.top) / rect.height - 0.5;
        sx(nx * -12); sy(ny * -7);
        tx(nx * -7);  ty(ny * -4);
      };
      const onLeave = () => {
        rect = null;
        sx(0); sy(0); tx(0); ty(0);
      };
      const clearRect = () => { rect = null; };

      this.addEventListener('pointerenter', onEnter, { passive: true });
      this.addEventListener('pointermove', onMove, { passive: true });
      this.addEventListener('pointerleave', onLeave);
      window.addEventListener('resize', clearRect, { passive: true });
      if (this.SA.onScroll) this.cleanups.push(this.SA.onScroll(clearRect));
      this.cleanups.push(() => {
        this.removeEventListener('pointerenter', onEnter);
        this.removeEventListener('pointermove', onMove);
        this.removeEventListener('pointerleave', onLeave);
        window.removeEventListener('resize', clearRect);
      });
    }
  }

  customElements.define('sa-page-hero', SAPageHero);
}
