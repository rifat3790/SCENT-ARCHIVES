/* ==========================================================================
   SA · Footer — wordmark baseline placement, seal draw-in, wordmark rise.
   Text/lines/rule reveal via sa-motion.
   ========================================================================== */
if (!customElements.get('sa-footer')) {
  class SAFooter extends HTMLElement {
    connectedCallback() {
      this.clip = this.querySelector('[data-ft-clip]');
      this.wm = this.clip && this.clip.querySelector('.sa-ft__wm');
      if (this.wm) {
        // Zero-size marker sitting exactly on the text baseline.
        this.marker = document.createElement('span');
        this.marker.className = 'sa-ft__wm-base';
        (this.wm.querySelector('[data-sa-script]') || this.wm).appendChild(this.marker);
        this.place = this.place.bind(this);
        this.place();
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(this.place);
        if ('ResizeObserver' in window) {
          this.ro = new ResizeObserver(() => {
            cancelAnimationFrame(this.raf);
            this.raf = requestAnimationFrame(this.place);
          });
          this.ro.observe(this.clip);
        }
      }

      const SA = window.SA || {};
      if (!SA.enabled || !window.gsap) return;
      this.ctx = gsap.context(() => this.build(SA), this);
    }

    disconnectedCallback() {
      this.ro && this.ro.disconnect();
      this.ctx && this.ctx.revert();
      this.ctx = null;
    }

    /* Put the script's baseline on the bottom edge (+ offset), whatever the font's metrics. */
    place() {
      const { wm, clip, marker } = this;
      if (!wm || !clip || !marker) return;
      // 1) fit: keep the Figma letter size, compress horizontally to the Figma width
      wm.classList.remove('is-placed', 'is-fitted');
      wm.style.top = '';
      wm.style.fontSize = '';
      wm.style.removeProperty('--sx');
      const target = wm.clientWidth;
      wm.classList.add('is-fitted');
      const natural = wm.scrollWidth;
      let sx = natural > 0 ? Math.min(1, target / natural) : 1;
      const MIN = 0.66;
      if (sx < MIN) {
        wm.style.fontSize = `${parseFloat(getComputedStyle(wm).fontSize) * (sx / MIN)}px`;
        sx = MIN;
      }
      wm.style.setProperty('--sx', sx.toFixed(4));
      const d = clip.dataset;
      const mobile = window.matchMedia('(max-width: 1023px)').matches;
      const pct = parseFloat(mobile ? d.baseM : d.base) || 0;
      const cs = getComputedStyle(wm);
      const fs = parseFloat(cs.fontSize) || 0;
      // gap is a Figma px value at the Figma letter size -> scale with the real letter size
      const size = parseFloat(mobile ? d.sizeM : d.size) || fs;
      const gap = (parseFloat(mobile ? d.gapM : d.gap) || 0) * (fs / size);
      // real ink height above the baseline (tallest letter), whatever the font
      const ascent = this.inkAscent(wm.textContent.trim(), cs, fs);
      const sink = (pct / 100) * fs;
      const h = Math.max(0, Math.round(gap + ascent - sink));
      if (Math.abs(clip.offsetHeight - h) > 0.5) clip.style.height = `${h}px`;
      const baseline = marker.getBoundingClientRect().top - wm.getBoundingClientRect().top;
      const top = h + sink - baseline;
      wm.style.top = `${Math.round(top * 10) / 10}px`;
      wm.classList.add('is-placed');
    }

    inkAscent(text, cs, fs) {
      try {
        const c = this._cv || (this._cv = document.createElement('canvas').getContext('2d'));
        c.font = `${cs.fontStyle} ${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
        const a = c.measureText(text).actualBoundingBoxAscent;
        if (a > 0) return a;
      } catch (e) { /* fall through */ }
      return fs * 0.8;
    }

    build(SA) {
      const seal = this.querySelector('[data-ft-seal]');
      const rings = seal ? seal.querySelectorAll('.sa-seal-lg__ring') : [];
      if (rings.length) {
        const wipe = seal.querySelector('.sa-seal-lg__wipe');
        const dots = seal.querySelectorAll('.sa-seal-lg__dot');
        gsap.set(rings, { strokeDasharray: 1, strokeDashoffset: 1 });
        if (wipe) gsap.set(wipe, { attr: { width: 0 } });
        gsap.set(dots, { scale: 0, transformOrigin: '50% 50%' });
        gsap.timeline({ scrollTrigger: { trigger: this, start: 'top 85%', once: true } })
          .to(rings, { strokeDashoffset: 0, duration: 1.2, ease: 'power3.inOut', stagger: 0.1 }, 0)
          .to(wipe, { attr: { width: 200 }, duration: 1, ease: 'power2.inOut' }, 0.4)
          .to(dots, { scale: 1, duration: 0.5, ease: 'back.out(3)', stagger: 0.08 }, 1);
      }

      // Wordmark rises out of the bottom edge as the footer comes into view.
      const move = this.querySelector('[data-ft-wm]');
      if (move && window.ScrollTrigger) {
        if (SA.finePointer) {
          gsap.fromTo(move, { yPercent: 45 }, {
            yPercent: 0, ease: 'none',
            scrollTrigger: { trigger: this, start: 'top bottom', end: 'bottom bottom', scrub: 0.6 },
          });
        } else {
          gsap.from(move, { yPercent: 40, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: this, start: 'top 80%', once: true } });
        }
      }
    }
  }
  customElements.define('sa-footer', SAFooter);
}
