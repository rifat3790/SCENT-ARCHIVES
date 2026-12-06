/* ==========================================================================
   SA · Archive begins — seal draw-in, gazelle walk (footsteps), hover hop
   Text (script / lines / link) is handled by the sa-motion engine.
   ========================================================================== */
if (!customElements.get('sa-archive-begins')) {
  class SAArchiveBegins extends HTMLElement {
    connectedCallback() {
      const SA = window.SA || {};
      if (!SA.enabled || !window.gsap) return;
      this.ctx = gsap.context(() => this.build(SA), this);
    }

    disconnectedCallback() {
      this.ctx && this.ctx.revert();
      this.ctx = null;
    }

    build(SA) {
      const trig = (el, start = 'top 85%') => ({ trigger: el, start, once: true });

      /* ---------------- seal: rings draw, monogram wipes in, dots pop */
      const seal = this.querySelector('[data-arc-seal]');
      if (seal) {
        const rings = seal.querySelectorAll('.sa-seal-lg__ring');
        const wipe = seal.querySelector('.sa-seal-lg__wipe');
        const dots = seal.querySelectorAll('.sa-seal-lg__dot');
        const tl = gsap.timeline({ scrollTrigger: trig(seal), defaults: { ease: 'expo.out' } });
        gsap.set(seal, { opacity: 1 });
        if (rings.length) {
          gsap.set(rings, { strokeDasharray: 1, strokeDashoffset: 1 });
          tl.to(rings, { strokeDashoffset: 0, duration: 1.3, ease: 'power3.inOut', stagger: 0.12 }, 0);
          if (wipe) {
            gsap.set(wipe, { attr: { width: 0 } });
            tl.to(wipe, { attr: { width: 200 }, duration: 1.1, ease: 'power2.inOut' }, 0.45);
          }
          if (dots.length) {
            gsap.set(dots, { scale: 0, transformOrigin: '50% 50%' });
            tl.to(dots, { scale: 1, duration: 0.6, ease: 'back.out(3)', stagger: 0.1 }, 1.1);
          }
        } else {
          tl.from(seal, { opacity: 0, scale: 0.92, duration: 1.1 });
        }
      }

      /* ---------------- gazelle: footsteps walk in, then it arrives */
      const gz = this.querySelector('[data-arc-gazelle]');
      if (!gz) return;
      const move = gz.querySelector('[data-arc-gz-move]');
      const prints = gz.querySelectorAll('.sa-gz__print');
      const body = gz.querySelector('.sa-gz__anim');
      gsap.set(gz, { opacity: 1 });

      if (!prints.length || !body) {
        gsap.from(move, { opacity: 0, y: 20, duration: 1.2, ease: 'expo.out', scrollTrigger: trig(gz) });
        return;
      }

      gsap.set(prints, { opacity: 0, scale: 0.3, transformOrigin: '50% 50%' });
      gsap.set(body, { opacity: 0, x: -14, y: 8, transformOrigin: '50% 100%' });

      const intro = gsap.timeline({ scrollTrigger: trig(gz, 'top 90%') });
      intro
        .to(prints, { opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(2.5)', stagger: { amount: 1.3 } }, 0)
        .to(body, { opacity: 1, x: 0, y: 0, duration: 1, ease: 'expo.out' }, 1.05)
        .to(body, { y: -6, rotation: -2, duration: 0.28, ease: 'power2.out' }, 1.55)
        .to(body, { y: 0, rotation: 0, duration: 0.5, ease: 'bounce.out' }, 1.83);

      // Walking loop: a soft wave runs along the trail toward the gazelle.
      if (this.dataset.loop === 'true') {
        const loop = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 2.2 });
        loop.to(prints, {
          opacity: 0.25, duration: 0.35, ease: 'sine.inOut', yoyo: true, repeat: 1,
          stagger: { amount: 1.6 },
        });
        intro.eventCallback('onComplete', () => {
          if (!window.ScrollTrigger) { loop.play(); return; }
          ScrollTrigger.create({
            trigger: gz, start: 'top bottom', end: 'bottom top',
            onToggle: (self) => (self.isActive ? loop.play() : loop.pause()),
            onRefresh: (self) => (self.isActive ? loop.play() : loop.pause()),
          });
        });
      }

      // Hover: a small hop. Fine pointer: gentle follow.
      let hopping = false;
      const hop = () => {
        if (hopping || intro.isActive()) return;
        hopping = true;
        gsap.timeline({ onComplete: () => { hopping = false; } })
          .to(body, { y: -10, rotation: -4, duration: 0.25, ease: 'power2.out' })
          .to(body, { y: 0, rotation: 0, duration: 0.55, ease: 'bounce.out' });
      };
      move.addEventListener('pointerenter', hop);
      move.addEventListener('click', hop);

      if (SA.finePointer) {
        const qx = gsap.quickTo(move, 'x', { duration: 0.6, ease: 'power3.out' });
        const qy = gsap.quickTo(move, 'y', { duration: 0.6, ease: 'power3.out' });
        const onMove = (e) => {
          const r = this.getBoundingClientRect();
          qx(((e.clientX - r.left) / r.width - 0.5) * 16);
          qy(((e.clientY - r.top) / r.height - 0.5) * 10);
        };
        const onLeave = () => { qx(0); qy(0); };
        this.addEventListener('pointermove', onMove);
        this.addEventListener('pointerleave', onLeave);
        return () => {
          this.removeEventListener('pointermove', onMove);
          this.removeEventListener('pointerleave', onLeave);
        };
      }
    }
  }
  customElements.define('sa-archive-begins', SAArchiveBegins);
}
