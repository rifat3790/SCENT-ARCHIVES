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
      const legFOLo = rigEl?.querySelector('.sa-gz__leg-fo-lo');
      const legFI = rigEl?.querySelector('.sa-gz__leg-fi');
      const legFILo = rigEl?.querySelector('.sa-gz__leg-fi-lo');
      const legHO = rigEl?.querySelector('.sa-gz__leg-ho');
      const legHOLo = rigEl?.querySelector('.sa-gz__leg-ho-lo');
      const legHI = rigEl?.querySelector('.sa-gz__leg-hi');
      const legHILo = rigEl?.querySelector('.sa-gz__leg-hi-lo');
      const headEl = rigEl?.querySelector('.sa-gz__head');
      const limbs = [legFO, legFOLo, legFI, legFILo, legHO, legHOLo, legHI, legHILo, headEl].filter(Boolean);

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

      // Smooth C1-continuous 4-beat quadruped leg solver:
      // phi in [0, duty)  = stance: steady ground sweep backward, supple lower-joint yield
      // phi in [duty, 1)  = swing: velocity-matched cosine forward reach + natural knee flex (front) or lag-to-reach (hind)
      const evalFrontLeg = (u, duty, amp, neutralUpper, kneeFold, neutralLower) => {
        const phi = ((u % 1) + 1) % 1;
        let sw;
        let knee;
        if (phi < duty) {
          const p = phi / duty;
          sw = 1 - 2 * p;
          knee = neutralLower * Math.sin(p * Math.PI);
        } else {
          const q = (phi - duty) / (1 - duty);
          const cosQ = (1 - Math.cos(q * Math.PI)) * 0.5;
          sw = -1 + 2 * (0.28 * q + 0.72 * cosQ);
          const fold = Math.sin(Math.pow(q, 0.85) * Math.PI);
          knee = kneeFold * fold;
        }
        return { upper: neutralUpper - amp * sw, lower: knee };
      };

      const evalHindLeg = (u, duty, amp, neutralUpper, hockFlex, neutralLower) => {
        const phi = ((u % 1) + 1) % 1;
        let sw;
        let hock;
        if (phi < duty) {
          const p = phi / duty;
          sw = 1 - 2 * p;
          hock = neutralLower * Math.sin(p * Math.PI);
        } else {
          const q = (phi - duty) / (1 - duty);
          const cosQ = (1 - Math.cos(q * Math.PI)) * 0.5;
          sw = -1 + 2 * (0.28 * q + 0.72 * cosQ);
          // Smooth positive flexion lifts the hock cleanly clear of ground during swing before planting flat
          hock = hockFlex * Math.sin(Math.pow(q, 0.72) * Math.PI);
        }
        return { upper: neutralUpper - amp * sw, lower: hock };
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
        const svgToPx = svgRect.width / 257;
        const pEnd = svgToSec(198, 184);
        const pTrailStart = svgToSec(2, 290);
        const pTrailMid = svgToSec(132, 214);

        const minTailMargin = bodyRect.width * (isMobile ? 0.42 : 0.52) + (isMobile ? 4 : 16);
        const startX = isLeftMode
          ? Math.max(minTailMargin, pEnd.x - Math.max(bodyRect.width * 1.4, secRect.width * 0.22))
          : Math.max(minTailMargin, secRect.width * (isMobile ? 0.04 : 0.045));
        const maxBottomY = secRect.height - Math.max(10, bodyRect.height * 0.05);
        const startY = isMobile
          ? Math.min(maxBottomY, pTrailStart.y - Math.min(6, bodyRect.height * 0.08))
          : Math.min(maxBottomY - Math.min(28, bodyRect.height * 0.24), Math.max(pEnd.y + bodyRect.height * 0.12, pTrailStart.y - Math.min(44, bodyRect.height * 0.34)));

        const approachSpan = Math.max(40, pTrailStart.x - startX);
        const lowDipY = isMobile
          ? Math.min(maxBottomY, (startY + pTrailStart.y) * 0.5 + Math.min(4, bodyRect.height * 0.04))
          : Math.min(maxBottomY, pTrailStart.y + Math.min(8, bodyRect.height * 0.05));

        const waypoints = !isMobile && approachSpan > 260
          ? [
              { x: startX, y: startY },
              { x: startX + approachSpan * 0.34, y: Math.min(maxBottomY, pTrailStart.y + Math.min(10, bodyRect.height * 0.08)) },
              { x: startX + approachSpan * 0.68, y: Math.min(maxBottomY, pTrailStart.y - Math.min(28, bodyRect.height * 0.21)) },
              pTrailStart,
              pTrailMid,
              pEnd,
            ]
          : approachSpan > (isMobile ? 48 : 80)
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

        const joinIdx = waypoints.length - 3;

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
        const stepsPerSeg = 28;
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

        const sampleAtArc = (target) => {
          const clamped = Math.max(0, Math.min(totalLen, target));
          let lo = 0;
          let hi = lut.length - 1;
          while (lo < hi - 1) {
            const mid = (lo + hi) >> 1;
            if (lut[mid].s <= clamped) lo = mid;
            else hi = mid;
          }
          const a = lut[lo];
          const b = lut[hi] || a;
          const span = b.s - a.s;
          const f = span > 0 ? (clamped - a.s) / span : 0;
          return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
        };

        const sampleAt = (normS) => sampleAtArc(Math.max(0, Math.min(1, normS)) * totalLen);

        const tangentAtArc = (target) => {
          const eps = Math.max(6, totalLen * 0.008);
          const p0 = sampleAtArc(target - eps);
          const p1 = sampleAtArc(target + eps);
          const dx = p1.x - p0.x;
          const dy = p1.y - p0.y;
          const len = Math.hypot(dx, dy) || 1;
          return { ux: dx / len, uy: dy / len };
        };

        // Precompute exact chronological reveal parameter along walk for all 48 SVG prints
        const printNodes = Array.from(prints).map((el, idx) => {
          const b = el.getBBox();
          const ptSec = svgToSec(b.x + b.width * 0.5, b.y + b.height * 0.5);
          // Match points along trail from sJoin..0.985 preserving natural artist order around final hooves
          let trigS;
          if (idx <= 27) {
            // Sequential prints up to torso entry map tightly to spline progress
            trigS = sJoin + (idx / 28) * Math.max(0.06, 0.90 - sJoin);
          } else {
            // Surrounding curve + under-hoof landing prints settle sequentially across final arrival stride
            trigS = 0.89 + ((idx - 28) / Math.max(1, prints.length - 28)) * 0.105;
          }
          return { el, pt: ptSec, trigS, revealed: false };
        });

        const hasCustomDur = Number.isFinite(customDur) && customDur > 0;
        let walkDur;
        if (isMobile) {
          // Poised, unhurried desert walk on mobile (~3.1s at 5s theme setting: neither 4s crawl nor 2s rush)
          const baseMobDur = Math.max(2.35, Math.min(2.95, totalLen / Math.max(62, bodyRect.width * 1.38)));
          const mobScale = hasCustomDur
            ? (customDur <= 2.6 ? Math.max(0.55, customDur / 2.6) : 1 + 0.055 * (customDur - 2.6))
            : 1;
          walkDur = Math.max(1.1, Math.min(3.55, baseMobDur * mobScale));
        } else {
          walkDur = hasCustomDur
            ? Math.max(0.5, customDur)
            : Math.max(2.2, Math.min(3.0, totalLen / 460));
        }

        // Calm quadruped cadence (~1.9 Hz on mobile, 2.5 Hz on desktop), landing cleanly into resting pose
        const stridePx = isMobile
          ? Math.max(44, bodyRect.width * 0.86)
          : Math.max(90, bodyRect.width * 1.62);
        const rawCycles = totalLen / stridePx;
        const durScale = Math.max(0.85, Math.min(1.4, walkDur / 2.8));
        const strideCycles = isMobile
          ? Math.max(5, Math.round(walkDur * 1.9)) + 0.18
          : Math.max(2.5, Math.round(rawCycles * durScale * 2) / 2);
        const stepAmp = isMobile
          ? Math.max(0.5, bodyRect.height * 0.007)
          : Math.max(1.2, bodyRect.height * 0.016);

        // Extract authentic artist-drawn cloven hoof pairs straight from SVG .sa-gz__trail paths
        // so walking prints share 100% identical organic woodcut shapes, scale & clarity with settled trail
        const centerOfPrints = (indices) => {
          let sx = 0;
          let sy = 0;
          let cnt = 0;
          for (let i = 0; i < indices.length; i++) {
            const el = prints[indices[i]];
            if (!el) continue;
            const b = el.getBBox();
            sx += b.x + b.width * 0.5;
            sy += b.y + b.height * 0.5;
            cnt++;
          }
          return cnt ? { x: sx / cnt, y: sy / cnt } : { x: 0, y: 0 };
        };

        const pairDefs = [
          { idx: [0, 1], draw: true },
          { idx: [2, 3], draw: true },
          { idx: [4, 5], draw: true },
          { idx: [6, 7], draw: true },
          { idx: [8], draw: false },
          { idx: [9], draw: false },
          { idx: [10, 11], draw: true },
          { idx: [12, 13], draw: true },
          { idx: [14, 15], draw: true },
          { idx: [16, 17], draw: true },
          { idx: [18, 19], draw: false },
          { idx: [20, 21], draw: false },
          { idx: [22, 23], draw: false },
        ];
        const pairCenters = pairDefs.map((d) => centerOfPrints(d.idx));
        const hasPath2D = typeof window.Path2D === 'function';
        const hoofGlyphs = [];
        if (hasPath2D) {
          for (let i = 0; i < pairDefs.length; i++) {
            if (!pairDefs[i].draw) continue;
            const elA = prints[pairDefs[i].idx[0]];
            const elB = prints[pairDefs[i].idx[1]];
            if (!elA || !elB) continue;
            const cPrev = pairCenters[Math.max(0, i - 1)];
            const cNext = pairCenters[Math.min(pairCenters.length - 1, i + 1)];
            const cCur = pairCenters[i];
            hoofGlyphs.push({
              p1: new Path2D(elA.getAttribute('d') || ''),
              p2: new Path2D(elB.getAttribute('d') || ''),
              cx: cCur.x,
              cy: cCur.y,
              angle: Math.atan2(cNext.y - cPrev.y, cNext.x - cPrev.x),
            });
          }
        }

        // Organic cloven hoof canvas stamps matching .sa-gz__print ink density & sizing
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
        const fallbackSize = Math.max(4.5, Math.min(7.5, 6.2 * svgToPx));
        const printLife = 2500;

        const drawHoofPair = (p, now) => {
          const age = now - p.t;
          if (age < 0) return true;
          if (age > printLife) return false;
          const k = age / printLife;
          let fade;
          if (k < 0.04) {
            fade = 0.60 + (k / 0.04) * 0.37;
          } else if (k < 0.42) {
            fade = 0.97;
          } else {
            fade = 0.97 * Math.pow(1 - (k - 0.42) / 0.58, 1.5);
          }
          if (fade <= 0.008) return false;
          const press = k < 0.04 ? 0.88 + 0.12 * (k / 0.04) : 1;
          ctx2d.save();
          ctx2d.translate(p.x, p.y);
          ctx2d.globalAlpha = fade;
          ctx2d.fillStyle = gzColor;
          if (p.glyph) {
            const gScale = svgToPx * 1.06 * press;
            ctx2d.rotate(p.a - p.glyph.angle);
            ctx2d.scale(gScale, gScale);
            ctx2d.translate(-p.glyph.cx, -p.glyph.cy);
            ctx2d.fill(p.glyph.p1);
            ctx2d.fill(p.glyph.p2);
          } else {
            ctx2d.rotate(p.a + Math.PI / 2);
            ctx2d.scale(press, press);
            const s = fallbackSize;
            for (const dir of [-1, 1]) {
              ctx2d.beginPath();
              ctx2d.moveTo(dir * 0.14 * s, -0.78 * s);
              ctx2d.bezierCurveTo(dir * 0.72 * s, -0.45 * s, dir * 0.82 * s, 0.35 * s, dir * 0.44 * s, 0.68 * s);
              ctx2d.bezierCurveTo(dir * 0.18 * s, 0.74 * s, dir * 0.08 * s, 0.18 * s, dir * 0.14 * s, -0.78 * s);
              ctx2d.fill();
            }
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
        const legOffsets = { ho: 0.00, fo: 0.22, hi: 0.50, fi: 0.72 };
        // Stamp authentic vector hoof pairs continuously along the curved path just behind the hind foot (~20 SVG units apart)
        const stepArcPx = Math.max(10, 20 * svgToPx);
        const hindLagArc = Math.max(12, 22 * svgToPx);
        let nextDropArc = Math.max(6, 12 * svgToPx);
        let stepSeq = 0;

        // Anchor walker at P0 and reveal articulated walking rig immediately before opacity rises
        const pInit = sampleAt(0);
        walker.setAttribute('transform', `translate(${((pInit.x - pEnd.x) * pxToSvg).toFixed(2)}, ${((pInit.y - pEnd.y) * pxToSvg).toFixed(2)})`);
        showRig();

        const setRot = (el, deg, cx, cy) => {
          if (el) el.setAttribute('transform', `rotate(${deg.toFixed(2)} ${cx} ${cy})`);
        };

        const launchInCtx = () => {
          const tl = gsap.timeline({
            onComplete: () => {
              walkingActive = false;
              showPose();
              walker.removeAttribute('transform');
              gsap.set(body, { y: 0, rotation: 0 });
              printNodes.forEach((n) => {
                if (!n.revealed) {
                  n.revealed = true;
                  gsap.to(n.el, { opacity: 1, scale: 1, duration: 0.24, ease: 'power2.out' });
                }
              });
              startIdleAndInteractive();
            },
          });

          tl.to(body, { opacity: 1, duration: isMobile ? 0.25 : 0.3, ease: 'power2.out' }, 0);

          tl.to(walkState, {
            s: 1,
            duration: walkDur,
            ease: 'sine.inOut',
            onUpdate: () => {
              const s = walkState.s;
              const curArc = s * totalLen;
              const pt = sampleAtArc(curArc);

              // Smooth bell envelope: mobile maintains full crisp stride until s=0.85 before calmly settling
              const envIn = Math.sin(Math.min(1, s / 0.08) * Math.PI * 0.5);
              const envOutStart = isMobile ? 0.85 : 0.78;
              const envOut = s > envOutStart ? 0.5 * (1 + Math.cos(((s - envOutStart) / (1 - envOutStart)) * Math.PI)) : 1;
              const env = envIn * envOut;

              const cycleBase = s * strideCycles;
              const phase = cycleBase * Math.PI * 2;
              // Smooth double-beat vertical sway & balanced spine poise (zero backward rear-up tilt)
              const bobY = -stepAmp * 0.5 * (1 - Math.cos(phase * 2)) * env;
              const tilt = (isMobile ? 0.35 : 0.55) * Math.sin(phase * 2) * env;

              walker.setAttribute(
                'transform',
                `translate(${((pt.x - pEnd.x) * pxToSvg).toFixed(2)}, ${((pt.y - pEnd.y) * pxToSvg).toFixed(2)})`
              );
              gsap.set(body, {
                y: bobY * pxToSvg,
                rotation: tilt,
              });

              // Symmetric 4-beat articulated walk with lifted hind hock swing clearance (zero ground-scrape limp)
              const ampH = (isMobile ? 9.5 : 10.5) * env;
              const ampF = (isMobile ? 10.5 : 11.5) * env;
              const qHO = evalHindLeg(cycleBase - legOffsets.ho, 0.64, ampH, (isMobile ? -1.5 : -2.0) * env, 15 * env, 2.5 * env);
              const qFO = evalFrontLeg(cycleBase - legOffsets.fo, 0.64, ampF, 14.0 * env, 21 * env, 2 * env);
              const qHI = evalHindLeg(cycleBase - legOffsets.hi, 0.64, ampH, -1.5 * env, 14 * env, 3.0 * env);
              const qFI = evalFrontLeg(cycleBase - legOffsets.fi, 0.64, ampF, -11.5 * env, 21 * env, 2 * env);

              setRot(legHO, qHO.upper, 167, 98);
              setRot(legHOLo, qHO.lower, 155.5, 150);
              setRot(legHI, qHI.upper, 182, 100);
              setRot(legHILo, qHI.lower, 174, 138);
              setRot(legFO, qFO.upper, 228, 98);
              setRot(legFOLo, qFO.lower, 233, 127);
              setRot(legFI, qFI.upper, 212, 100);
              setRot(legFILo, qFI.lower, 210, 129);

              // Head counter-balances stride rhythm naturally so head glides serenely level
              setRot(headEl, -0.7 * Math.sin(phase * 2) * env, 216, 76);

              // Stamp authentic vector woodcut cloven footprints every ~20 SVG units along the sand path behind hind hooves
              const maxCanvasArc = Math.max(0, joinArcLen - 6 * svgToPx);
              while (nextDropArc <= curArc - hindLagArc && nextDropArc < maxCanvasArc) {
                const pDrop = sampleAtArc(nextDropArc);
                const { ux, uy } = tangentAtArc(nextDropArc);
                const side = stepSeq % 2 === 0 ? 1 : -1;
                const latOff = (side * (4.2 + (stepSeq % 3) * 0.9)) * svgToPx;
                const fx = pDrop.x - uy * latOff;
                const fy = pDrop.y + ux * latOff;
                if (fx < pTrailStart.x + 6 * svgToPx && fx > 6) {
                  walkPrints.push({
                    x: fx,
                    y: fy,
                    a: Math.atan2(uy, ux) + side * 0.06 + (Math.random() - 0.5) * 0.06,
                    glyph: hoofGlyphs.length ? hoofGlyphs[stepSeq % hoofGlyphs.length] : null,
                    t: performance.now(),
                  });
                }
                stepSeq++;
                nextDropArc += stepArcPx * (0.9 + (stepSeq % 3) * 0.1);
              }

              // Reveal permanent SVG cloven trail prints progressively as hooves walk across each spot
              for (let i = 0; i < printNodes.length; i++) {
                const pn = printNodes[i];
                if (!pn.revealed && s >= pn.trigS) {
                  pn.revealed = true;
                  gsap.to(pn.el, {
                    opacity: 1,
                    scale: 1,
                    duration: 0.22,
                    ease: 'power2.out',
                  });
                }
              }
            },
          }, 0)
            // Graceful calm poise settle on arrival (zero fake bounce limp)
            .call(() => {
              showPose();
              setRot(headEl, -1.2, 216, 76);
            })
            .to({}, { duration: 0.14 })
            .call(() => {
              if (headEl) headEl.removeAttribute('transform');
            });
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
