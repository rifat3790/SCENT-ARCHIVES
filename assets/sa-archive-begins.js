/* ==========================================================================
   Scent Archives — Archive Begins (configurable gazelle walk-in + articulated legs)
   Features:
   - Theme-editor toggle (data-walk="true|false"): off restores original in-place reveal
   - Configurable walk timer (data-walk-duration in seconds)
   - Articulated 4-leg + subtle head gait (.sa-gz__rig) with seamless handoff to resting pose
   - Smooth arc-length curved path + dissolving canvas footprints + SVG trail reveal
   ========================================================================== */
(() => {
  if (customElements.get('sa-archive-begins')) return;

  class SAArchiveBegins extends HTMLElement {
    connectedCallback() {
      const SA = window.SA || {};
      if (!SA.enabled || !window.gsap) return;
      this.cleanups = [];
      this.ctx = gsap.context(() => this.build(SA), this);
    }

    disconnectedCallback() {
      this.cleanups?.forEach((fn) => fn());
      this.cleanups = [];
      if (this.ctx) {
        this.ctx.revert();
        this.ctx = null;
      }
    }

    build(SA) {
      const trig = (target, start = 'top 82%') => ({ trigger: target, start, once: true });

      // Seal strokes draw + emblem wipe
      const seal = this.querySelector('[data-arc-seal]');
      if (seal) {
        const rings = seal.querySelectorAll('.sa-seal-lg__ring');
        const wipe = seal.querySelector('.sa-seal-lg__wipe');
        const dots = seal.querySelectorAll('.sa-seal-lg__dot');
        if (rings.length && wipe) {
          gsap.set(rings, { strokeDasharray: 1, strokeDashoffset: 1 });
          gsap.set(wipe, { attr: { width: 0 } });
          gsap.set(dots, { opacity: 0, scale: 0, transformOrigin: '50% 50%' });

          gsap.timeline({ scrollTrigger: trig(seal, 'top 84%') })
            .to(rings, { strokeDashoffset: 0, duration: 1.5, ease: 'power3.inOut', stagger: 0.14 })
            .to(wipe, { attr: { width: 200 }, duration: 1.1, ease: 'power3.inOut' }, 0.35)
            .to(dots, { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(2)', stagger: 0.08 }, 0.8);
        } else {
          gsap.from(seal, { opacity: 0, scale: 0.92, duration: 1.2, ease: 'expo.out', scrollTrigger: trig(seal, 'top 84%') });
        }
      }

      const gz = this.querySelector('[data-arc-gazelle]');
      if (!gz) return;
      const move = gz.querySelector('[data-arc-gz-move]');
      const svg = gz.querySelector('.sa-gz');
      const walkEl = gz.querySelector('.sa-gz__walk');
      const prints = gz.querySelectorAll('.sa-gz__print');
      const body = gz.querySelector('.sa-gz__anim');
      const poseEl = gz.querySelector('.sa-gz__pose');
      const rigEl = gz.querySelector('.sa-gz__rig');

      gsap.set(gz, { opacity: 1 });

      if (!prints.length || !body) {
        gsap.from(move, { opacity: 0, x: -60, y: 18, duration: 1.4, ease: 'expo.out', scrollTrigger: trig(gz) });
        return;
      }

      const walker = walkEl || body;
      const trailLoop = this.dataset.loop === 'true';
      const walkEnabled = this.dataset.walk !== 'false';
      const customDur = parseFloat(this.dataset.walkDuration);

      let walkingActive = false;
      let started = false;
      let idleLoop = null;
      let canvasRef = null;
      let canvasRaf = 0;

      const startIdleAndInteractive = () => {
        if (!trailLoop) return;
        idleLoop = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 2.2 });
        idleLoop.to(prints, {
          opacity: 0.25, duration: 0.35, ease: 'sine.inOut', yoyo: true, repeat: 1,
          stagger: { amount: 1.6 },
        });
        if (!window.ScrollTrigger) {
          idleLoop.play();
        } else {
          const idleTrig = ScrollTrigger.create({
            trigger: gz, start: 'top bottom', end: 'bottom top',
            onToggle: (self) => (self.isActive ? idleLoop.play() : idleLoop.pause()),
            onRefresh: (self) => (self.isActive ? idleLoop.play() : idleLoop.pause()),
          });
          this.cleanups.push(() => idleTrig.kill());
        }
      };

      const bindInteractive = () => {
        let hopping = false;
        const hop = () => {
          if (hopping || walkingActive) return;
          hopping = true;
          gsap.timeline({ onComplete: () => { hopping = false; } })
            .to(body, { y: -10, rotation: -4, duration: 0.25, ease: 'power2.out' })
            .to(body, { y: 0, rotation: 0, duration: 0.55, ease: 'bounce.out' });
        };
        move.addEventListener('pointerenter', hop);
        move.addEventListener('click', hop);
        this.cleanups.push(() => {
          move.removeEventListener('pointerenter', hop);
          move.removeEventListener('click', hop);
        });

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
          this.cleanups.push(() => {
            this.removeEventListener('pointermove', onMove);
            this.removeEventListener('pointerleave', onLeave);
          });
        }
      };

      // When walk-in animation is disabled in Theme Editor: exact original in-place reveal
      if (!walkEnabled) {
        if (poseEl) poseEl.removeAttribute('display');
        if (rigEl) rigEl.setAttribute('display', 'none');
        gsap.set(prints, { opacity: 0, scale: 0.3, transformOrigin: '50% 50%' });
        gsap.set(body, { opacity: 0, y: 12, transformOrigin: '50% 100%' });

        const tl = gsap.timeline({
          scrollTrigger: window.ScrollTrigger ? trig(gz, 'top 86%') : undefined,
          onComplete: startIdleAndInteractive,
        });
        tl.to(prints, { opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(2)', stagger: 0.03 })
          .to(body, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out' }, '-=0.2')
          .to(body, { y: -8, rotation: -3, duration: 0.25, ease: 'power2.out' })
          .to(body, { y: 0, rotation: 0, duration: 0.45, ease: 'bounce.out' });

        this.cleanups.push(() => { if (idleLoop) idleLoop.kill(); });
        bindInteractive();
        return;
      }

      // Walk-in mode enabled: hide body & trail until walk triggers
      gsap.set(prints, { opacity: 0, scale: 0.3, transformOrigin: '50% 50%' });
      gsap.set(body, { opacity: 0, transformOrigin: '50% 100%' });

      const legFO = rigEl?.querySelector('.sa-gz__leg-fo');
      const legFI = rigEl?.querySelector('.sa-gz__leg-fi');
      const legHO = rigEl?.querySelector('.sa-gz__leg-ho');
      const legHI = rigEl?.querySelector('.sa-gz__leg-hi');
      const headEl = rigEl?.querySelector('.sa-gz__head');
      const limbs = [legFO, legFI, legHO, legHI, headEl].filter(Boolean);

      const showPose = () => {
        if (rigEl) rigEl.setAttribute('display', 'none');
        if (poseEl) poseEl.removeAttribute('display');
        limbs.forEach((el) => el.removeAttribute('transform'));
      };

      const showRig = () => {
        if (rigEl && poseEl) {
          poseEl.setAttribute('display', 'none');
          rigEl.removeAttribute('display');
        }
      };

      const launchWalk = () => {
        if (started) return;
        started = true;
        walkingActive = true;

        const secRect = this.getBoundingClientRect();
        const svgRect = (svg || move).getBoundingClientRect();
        const bodyRect = body.getBoundingClientRect();
        const isMobile = window.innerWidth <= 1023;
        const isLeftMode = this.classList.contains('sa-arc--gz-left') && !isMobile;

        // Guard degenerate rects in hidden/zero-width containers
        if (!secRect.width || !svgRect.width || !bodyRect.width) {
          showPose();
          gsap.set(prints, { opacity: 1, scale: 1 });
          gsap.set(body, { opacity: 1 });
          walkingActive = false;
          startIdleAndInteractive();
          return;
        }

        const svgToSec = (sx, sy) => ({
          x: (svgRect.left - secRect.left) + (sx / 257) * svgRect.width,
          y: (svgRect.top - secRect.top) + (sy / 296) * svgRect.height,
        });

        const pxToSvg = 257 / svgRect.width;
        const pEnd = svgToSec(198, 184);
        const pTrailStart = svgToSec(2, 290);
        const pTrailMid = svgToSec(132, 214);

        const minTailMargin = bodyRect.width * 0.52 + (isMobile ? 8 : 16);
        const startX = isLeftMode
          ? Math.max(minTailMargin, pEnd.x - Math.max(bodyRect.width * 1.4, secRect.width * 0.22))
          : Math.max(minTailMargin, secRect.width * (isMobile ? 0.10 : 0.045));
        const maxBottomY = secRect.height - Math.max(10, bodyRect.height * 0.05);
        const startY = isMobile
          ? Math.min(maxBottomY, Math.max(pEnd.y + bodyRect.height * 0.34, pTrailStart.y + bodyRect.height * 0.06))
          : maxBottomY;

        const approachSpan = Math.max(40, pTrailStart.x - startX);
        const lowDipY = isMobile
          ? Math.min(maxBottomY, Math.max(startY, pTrailStart.y) + Math.min(18, bodyRect.height * 0.08))
          : maxBottomY;

        const waypoints = approachSpan > (isMobile ? 48 : 80)
          ? [
              { x: startX, y: startY },
              { x: startX + approachSpan * (isMobile ? 0.48 : 0.62), y: lowDipY },
              pTrailStart,
              pTrailMid,
              pEnd,
            ]
          : [
              { x: Math.min(startX, pTrailStart.x - 24), y: startY },
              pTrailStart,
              pTrailMid,
              pEnd,
            ];

        const joinIdx = waypoints.length === 5 ? 2 : 1;

        const catmull = (p0, p1, p2, p3, t) => {
          const t2 = t * t;
          const t3 = t2 * t;
          return {
            x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
            y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
          };
        };

        const lut = [];
        let totalLen = 0;
        let joinArcLen = 0;
        const stepsPerSeg = 26;
        const segCount = waypoints.length - 1;
        for (let seg = 0; seg < segCount; seg++) {
          const w0 = waypoints[Math.max(0, seg - 1)];
          const w1 = waypoints[seg];
          const w2 = waypoints[seg + 1];
          const w3 = waypoints[Math.min(segCount, seg + 2)];
          for (let k = seg === 0 ? 0 : 1; k <= stepsPerSeg; k++) {
            const pt = catmull(w0, w1, w2, w3, k / stepsPerSeg);
            pt.y = Math.min(maxBottomY, pt.y);
            if (lut.length) {
              const prev = lut[lut.length - 1];
              totalLen += Math.hypot(pt.x - prev.x, pt.y - prev.y);
            }
            lut.push({ s: totalLen, x: pt.x, y: pt.y });
            if (seg === joinIdx - 1 && k === stepsPerSeg) joinArcLen = totalLen;
          }
        }
        const sJoin = totalLen > 0 ? joinArcLen / totalLen : 0.7;

        const sampleAt = (normS) => {
          const target = Math.max(0, Math.min(1, normS)) * totalLen;
          let lo = 0;
          let hi = lut.length - 1;
          while (lo < hi - 1) {
            const mid = (lo + hi) >> 1;
            if (lut[mid].s <= target) lo = mid;
            else hi = mid;
          }
          const a = lut[lo];
          const b = lut[hi] || a;
          const span = b.s - a.s;
          const f = span > 0 ? (target - a.s) / span : 0;
          return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
        };

        const hasCustomDur = Number.isFinite(customDur) && customDur > 0;
        const walkDur = hasCustomDur
          ? Math.max(0.5, isMobile ? Math.max(0.65, customDur * 0.8) : customDur)
          : (isMobile
              ? Math.max(1.35, Math.min(1.9, totalLen / 160))
              : Math.max(2.05, Math.min(2.85, totalLen / 490)));

        // Scale leg stride cycles with both path length and user walk timer so steps stay grounded
        const baseCycles = Math.max(3, totalLen / Math.max(46, bodyRect.width * 0.82));
        const durFactor = Math.max(0.75, Math.min(1.8, walkDur / 2.6));
        const strideCycles = Math.max(2.5, Math.round(baseCycles * durFactor * 2) / 2);
        const stepAmp = Math.max(2.5, bodyRect.height * 0.036);

        // Transient canvas stamps cloven hoof prints beneath approach strides & dissolves cleanly
        const gzColor = getComputedStyle(gz).color || '#30172C';
        const cv = document.createElement('canvas');
        cv.className = 'sa-arc__walk-cv';
        cv.setAttribute('aria-hidden', 'true');
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        cv.width = Math.round(secRect.width * dpr);
        cv.height = Math.round(secRect.height * dpr);
        this.appendChild(cv);
        canvasRef = cv;
        const ctx2d = cv.getContext('2d');
        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);

        const walkPrints = [];
        let lastStamp = null;
        let side = 1;
        const printSize = Math.max(3.2, Math.min(6.2, bodyRect.width * 0.036));
        const stepDist = Math.max(18, bodyRect.width * 0.24);
        const spread = Math.max(2.5, printSize * 0.85);
        const printLife = 1550;

        const drawHoofPair = (p, now) => {
          const age = now - p.t;
          if (age < 0) return true;
          if (age > printLife) return false;
          const k = age / printLife;
          const alpha = (k < 0.08 ? 0.38 + (k / 0.08) * 0.22 : 0.6 * Math.pow(1 - (k - 0.08) / 0.92, 1.35));
          if (alpha <= 0.005) return false;
          ctx2d.save();
          ctx2d.translate(p.x, p.y);
          ctx2d.rotate(p.a);
          ctx2d.globalAlpha = alpha;
          ctx2d.fillStyle = gzColor;
          const s = p.size;
          for (const dir of [-1, 1]) {
            ctx2d.beginPath();
            ctx2d.moveTo(dir * 0.18 * s, -s);
            ctx2d.quadraticCurveTo(dir * 0.92 * s, -0.1 * s, dir * 0.55 * s, 0.85 * s);
            ctx2d.quadraticCurveTo(dir * 0.18 * s, 0.95 * s, dir * 0.12 * s, 0.18 * s);
            ctx2d.closePath();
            ctx2d.fill();
          }
          ctx2d.restore();
          return true;
        };

        const tickCanvas = () => {
          ctx2d.clearRect(0, 0, secRect.width, secRect.height);
          const now = performance.now();
          for (let i = walkPrints.length - 1; i >= 0; i--) {
            if (!drawHoofPair(walkPrints[i], now)) walkPrints.splice(i, 1);
          }
          if (walkingActive || walkPrints.length) {
            canvasRaf = requestAnimationFrame(tickCanvas);
          } else {
            canvasRaf = 0;
            if (canvasRef && canvasRef.parentNode) canvasRef.parentNode.removeChild(canvasRef);
            canvasRef = null;
          }
        };
        canvasRaf = requestAnimationFrame(tickCanvas);

        const walkState = { s: 0 };
        const svgPrintCount = prints.length;
        let svgPrintRevealIdx = 0;
        const trailSpan = Math.max(0.05, 0.985 - sJoin);

        // Anchor walker at P0 and reveal articulated walking rig immediately before opacity rises
        const pInit = sampleAt(0);
        gsap.set(walker, { x: (pInit.x - pEnd.x) * pxToSvg, y: (pInit.y - pEnd.y) * pxToSvg });
        showRig();

        const launchInCtx = () => {
          const tl = gsap.timeline({
            onComplete: () => {
              walkingActive = false;
              showPose();
              gsap.set(walker, { clearProps: 'transform' });
              gsap.set(body, { y: 0, rotation: 0 });
              if (svgPrintRevealIdx < svgPrintCount) {
                gsap.to(Array.from(prints).slice(svgPrintRevealIdx), {
                  opacity: 1, scale: 1, duration: 0.28, ease: 'back.out(2)', stagger: 0.015,
                });
                svgPrintRevealIdx = svgPrintCount;
              }
              startIdleAndInteractive();
            },
          });

          gsap.to(body, { opacity: 1, duration: 0.32, ease: 'power2.out' });

          tl.to(walkState, {
            s: 1,
            duration: walkDur,
            ease: 'power1.inOut',
            onUpdate: () => {
              const s = walkState.s;
              const pt = sampleAt(s);

              const envIn = Math.min(1, s / 0.1);
              const envOut = s > 0.85 ? 0.5 * (1 + Math.cos(((s - 0.85) / 0.15) * Math.PI)) : 1;
              const env = Math.sin(envIn * Math.PI * 0.5) * envOut;

              const phase = s * strideCycles * Math.PI * 2;
              const swing = (Math.sin(phase) - 0.16 * Math.sin(phase * 2)) * env;
              const bobY = -Math.abs(Math.sin(phase)) * stepAmp * env;
              const tilt = Math.cos(phase * 2) * 1.4 * env;

              gsap.set(walker, {
                x: (pt.x - pEnd.x) * pxToSvg,
                y: (pt.y - pEnd.y) * pxToSvg,
              });
              gsap.set(body, {
                y: bobY * pxToSvg,
                rotation: tilt,
              });

              // Realistic diagonal quadruped gait + gentle 2-beat head balance
              if (legFO) gsap.set(legFO, { svgOrigin: '230 97', rotation: -11.5 * swing });
              if (legFI) gsap.set(legFI, { svgOrigin: '211 100', rotation: 10.5 * swing });
              if (legHO) gsap.set(legHO, { svgOrigin: '166 99', rotation: -8.5 * swing });
              if (legHI) gsap.set(legHI, { svgOrigin: '183 100', rotation: 9 * swing });
              if (headEl) gsap.set(headEl, { svgOrigin: '216 76', rotation: 2.0 * Math.cos(phase * 2) * env });

              // Stamp transient fading hoof prints up to entry of permanent SVG trail
              if (s <= sJoin + 0.02) {
                if (!lastStamp) {
                  lastStamp = { x: pt.x, y: pt.y };
                } else {
                  const dx = pt.x - lastStamp.x;
                  const dy = pt.y - lastStamp.y;
                  const d = Math.hypot(dx, dy);
                  if (d >= stepDist) {
                    const ux = dx / d;
                    const uy = dy / d;
                    const ang = Math.atan2(dy, dx) + Math.PI / 2;
                    lastStamp.x += ux * d;
                    lastStamp.y += uy * d;
                    walkPrints.push({
                      x: lastStamp.x - uy * spread * side,
                      y: lastStamp.y + ux * spread * side,
                      a: ang,
                      size: printSize,
                      t: performance.now(),
                    });
                    side = -side;
                  }
                }
              }

              // Reveal permanent SVG prints progressively as hooves traverse trail segment
              if (s >= sJoin) {
                const frac = Math.min(1, (s - sJoin) / trailSpan);
                const targetIdx = Math.floor(frac * svgPrintCount);
                while (svgPrintRevealIdx < targetIdx && svgPrintRevealIdx < svgPrintCount) {
                  gsap.to(prints[svgPrintRevealIdx], {
                    opacity: 1, scale: 1, duration: 0.32, ease: 'back.out(2.1)',
                  });
                  svgPrintRevealIdx++;
                }
              }
            },
          }, 0)
            // Handoff to clean original vector before arrival hop
            .call(showPose)
            .to(body, { y: -6, rotation: -2, duration: 0.25, ease: 'power2.out' })
            .to(body, { y: 0, rotation: 0, duration: 0.45, ease: 'bounce.out' });
        };

        if (this.ctx) this.ctx.add(launchInCtx);
        else launchInCtx();
      };

      if (!window.ScrollTrigger) {
        launchWalk();
      } else {
        const trigSec = ScrollTrigger.create({
          trigger: this,
          start: 'top 42%',
          once: true,
          onEnter: launchWalk,
        });
        const trigGz = ScrollTrigger.create({
          trigger: gz,
          start: 'top 96%',
          once: true,
          onEnter: launchWalk,
        });
        this.cleanups.push(() => {
          trigSec.kill();
          trigGz.kill();
        });
      }

      this.cleanups.push(() => {
        showPose();
        if (idleLoop) idleLoop.kill();
        if (canvasRaf) cancelAnimationFrame(canvasRaf);
        if (canvasRef && canvasRef.parentNode) canvasRef.parentNode.removeChild(canvasRef);
      });

      bindInteractive();
    }
  }
  customElements.define('sa-archive-begins', SAArchiveBegins);
})();
