/* ==========================================================================
   SA · Hero — intro timeline, WebGL "scent mist" shader, scroll + pointer FX
   ========================================================================== */
if (!customElements.get('sa-hero')) {
  const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

  const FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uRes;
uniform vec2 uImg;
uniform vec2 uFocal;
uniform float uTime;
uniform vec2 uMouse;
uniform float uHover;
uniform float uMist;
uniform float uMouseStr;
uniform float uScroll;
uniform float uReveal;
uniform vec3 uRevealColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p = p * 2.03 + 17.0;
    a *= 0.5;
  }
  return v;
}
vec2 cover(vec2 uv) {
  float rs = uRes.x / uRes.y;
  float ri = uImg.x / uImg.y;
  vec2 s = rs > ri ? vec2(1.0, ri / rs) : vec2(rs / ri, 1.0);
  return uv * s + (1.0 - s) * uFocal;
}
vec3 sampleImg(vec2 uv) {
  return texture2D(uTex, cover(uv)).rgb;
}

void main() {
  float aspect = uRes.x / uRes.y;
  float t = uTime;
  vec2 uv = vUv;

  // Intro + scroll zoom
  float zoom = 1.0 + (1.0 - uReveal) * 0.14 + uScroll * 0.08;
  uv = (uv - 0.5) / zoom + 0.5;

  // Drifting mist displacement
  vec2 q = vec2(
    fbm(uv * 2.2 + vec2(t * 0.035, t * 0.020)),
    fbm(uv * 2.2 + vec2(5.2 - t * 0.025, 1.3 + t * 0.030))
  );
  uv += (q - 0.5) * 0.024 * uMist;

  // Cursor lens + soft ripple
  vec2 d = vUv - uMouse;
  d.x *= aspect;
  float dist = length(d);
  float m = smoothstep(0.42, 0.0, dist) * uHover * uMouseStr;
  vec2 dir = dist > 0.0001 ? d / dist : vec2(0.0);
  float ripple = sin(dist * 26.0 - t * 2.2) * 0.5 + 0.5;
  vec2 offs = dir * m * (0.03 + ripple * 0.012);
  offs.x /= aspect;
  uv -= offs;

  // Chromatic split around the cursor
  float ca = m * 0.0065 + uScroll * 0.003;
  vec3 col;
  col.r = sampleImg(uv + vec2(ca, ca * 0.3)).r;
  col.g = sampleImg(uv).g;
  col.b = sampleImg(uv - vec2(ca, ca * 0.3)).b;

  // Soft blur while scrolling away
  if (uScroll > 0.01) {
    float b = uScroll * 0.006;
    vec3 acc = col;
    acc += sampleImg(uv + vec2(b, 0.0));
    acc += sampleImg(uv - vec2(b, 0.0));
    acc += sampleImg(uv + vec2(0.0, b));
    acc += sampleImg(uv - vec2(0.0, b));
    col = acc / 5.0;
  }

  // Warm light under the cursor + mist haze
  col += vec3(1.0, 0.86, 0.66) * m * 0.07;
  col = mix(col, col + vec3(0.9, 0.8, 0.65) * 0.07, q.x * uMist * 0.7);
  col *= 1.0 - uScroll * 0.35;

  // Mist-clearing reveal (from the bottom up)
  if (uReveal < 0.999) {
    float n = fbm(vUv * 3.2 + t * 0.05);
    float v = n * 0.55 + vUv.y * 0.45;
    float edge = uReveal * 1.5 - 0.25;
    float mask = 1.0 - smoothstep(edge - 0.22, edge, v);
    col = mix(uRevealColor, col, mask);
  }

  gl_FragColor = vec4(col, 1.0);
}`;

  const hexToRgb = (hex) => {
    const h = (hex || '#2a1f15').replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  };

  class SAHero extends HTMLElement {
    connectedCallback() {
      this.SA = window.SA || {};
      const q = (s) => this.querySelector(s);
      const qa = (s) => Array.from(this.querySelectorAll(s));
      this.el = {
        media: q('.sa-hero__media'),
        mediaInner: q('.sa-hero__media-inner'),
        img: q('.sa-hero__img'),
        canvas: q('.sa-hero__canvas'),
        content: q('.sa-hero__content'),
        title: q('.sa-hero__title'),
        titleInner: q('.sa-hero__title-inner'),
        sub: q('.sa-hero__subtitle'),
        cta: q('.sa-hero__cta'),
        btnLine: q('.sa-hero__btn-line'),
        corners: q('.sa-hero__corners'),
        cornerH: qa('.sa-hero__c-h'),
        cornerV: qa('.sa-hero__c-v'),
        scroll: q('.sa-hero__scroll'),
        scrollLine: q('.sa-hero__scroll-line'),
        scrollDot: q('.sa-hero__scroll-dot'),
      };
      const d = this.dataset;
      this.opts = {
        intro: d.intro !== 'false',
        webgl: d.webgl === 'true',
        webglMobile: d.webglMobile === 'true',
        mist: (parseFloat(d.mist) || 0) / 100,
        mouse: (parseFloat(d.mouse) || 0) / 100,
        parallax: d.parallax === 'true',
        mouseParallax: d.mouseParallax === 'true',
        revealColor: hexToRgb(d.revealColor),
      };
      this.destroyed = false;
      this.cleanups = [];

      if (this.el.scroll) {
        const onScrollCue = () => {
          const next = this.closest('.shopify-section');
          const target = next && next.nextElementSibling;
          if (target) this.SA.scrollTo ? this.SA.scrollTo(target) : target.scrollIntoView({ behavior: 'smooth' });
        };
        this.el.scroll.addEventListener('click', onScrollCue);
      }

      // Keep the script title on one line, scaled to the Figma width.
      this.fitTitle = this.fitTitle.bind(this);
      this.fitTitle();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(this.fitTitle);
      if ('ResizeObserver' in window) {
        let lastW = 0;
        this.fitRo = new ResizeObserver(([entry]) => {
          const w = Math.round(entry.contentRect.width);
          if (w !== lastW) { lastW = w; this.fitTitle(); }
        });
        this.fitRo.observe(this);
      }

      if (!this.SA.enabled) {
        this.classList.add('is-static');
        return;
      }

      this.ctx = gsap.context(() => this.setInitial(), this);
      this.boot();
    }

    fitTitle() {
      const { title, titleInner } = this.el;
      if (!title || !titleInner) return;
      title.style.fontSize = '';
      const mobile = window.matchMedia('(max-width: 767px)').matches;
      const pct = parseFloat(mobile ? this.dataset.titleMaxMobile : this.dataset.titleMax) || 83;
      const frame = this.querySelector('.sa-hero__frame') || this;
      const maxW = frame.clientWidth * (pct / 100);
      const fs = parseFloat(getComputedStyle(title).fontSize);
      const pad = fs * 0.36; // inner horizontal padding (.18em × 2)
      const w = titleInner.offsetWidth - pad;
      if (w > maxW && w > 0) title.style.fontSize = `${(fs * maxW) / w}px`;
    }

    disconnectedCallback() {
      this.destroyed = true;
      this.fitRo && this.fitRo.disconnect();
      this.cleanups.forEach((fn) => fn && fn());
      if (this.split) this.split.revert();
      if (this.ctx) this.ctx.revert();
      this.destroyGL();
    }

    /* ------------------------------------------------------------ intro */
    setInitial() {
      const e = this.el;
      if (!this.opts.intro) return;
      gsap.set(e.media, { opacity: 0 });
      if (e.titleInner) gsap.set(e.titleInner, { '--p': '0%', filter: 'blur(12px)', yPercent: 6 });
      if (e.title) gsap.set(e.title, { opacity: 1 });
      if (e.sub) gsap.set(e.sub, { opacity: 0 });
      if (e.cta) gsap.set(e.cta, { opacity: 0, y: 18 });
      if (e.btnLine) gsap.set(e.btnLine, { scaleX: 0, transformOrigin: 'left center' });
      if (e.corners) {
        gsap.set(e.corners, { opacity: 1 });
        gsap.set(e.cornerH, { scaleX: 0 });
        gsap.set(e.cornerV, { scaleY: 0 });
      }
      if (e.scroll) {
        gsap.set(e.scroll, { opacity: 1 });
        gsap.set(e.scrollLine, { scaleY: 0 });
        gsap.set(e.scrollDot, { opacity: 0, scale: 0 });
      }
    }

    async boot() {
      const isMobile = this.SA.mqMobile && this.SA.mqMobile.matches;
      const wantGL = this.opts.webgl && this.el.img && (!isMobile || this.opts.webglMobile);

      await Promise.all([
        this.SA.fontsReady ? this.SA.fontsReady(700) : Promise.resolve(),
        this.SA.imageReady ? this.SA.imageReady(this.el.img, 1200) : Promise.resolve(),
      ]);
      if (this.destroyed) return;

      if (wantGL) this.initGL();
      this.ctx.add(() => {
        this.playIntro();
        this.initScroll();
      });
      this.initPointer();
    }

    playIntro() {
      const e = this.el;
      const u = this.uniforms;

      if (!this.opts.intro) {
        if (u) u.reveal = 1;
        e.scroll && e.scroll.classList.add('is-looping');
        document.dispatchEvent(new CustomEvent('sa:hero-intro'));
        return;
      }

      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      this.introTl = tl;

      // Media
      if (u) {
        gsap.set(e.media, { opacity: 1 });
        tl.to(u, { reveal: 1, duration: 1.8, ease: 'power2.inOut' }, 0);
      } else {
        tl.to(e.media, { opacity: 1, duration: 0.9, ease: 'power2.out' }, 0);
        if (e.img) tl.fromTo(e.img, { scale: 1.16, filter: 'blur(14px)' }, { scale: 1, filter: 'blur(0px)', duration: 1.8, clearProps: 'filter' }, 0);
      }

      tl.call(() => document.dispatchEvent(new CustomEvent('sa:hero-intro')), null, 0.35);

      // Title — handwriting sweep
      if (e.titleInner) {
        tl.to(e.titleInner, { '--p': '130%', duration: 1.6, ease: 'power2.inOut' }, 0.25)
          .to(e.titleInner, { filter: 'blur(0px)', yPercent: 0, duration: 1.4, clearProps: 'filter,transform' }, 0.25)
          .call(() => e.titleInner.classList.add('is-written'), null, 1.85);
      }

      // Corners draw from each corner
      if (e.corners) {
        tl.to(e.cornerH, { scaleX: 1, duration: 1.1, ease: 'expo.inOut', stagger: 0.05 }, 0.6)
          .to(e.cornerV, { scaleY: 1, duration: 1.1, ease: 'expo.inOut', stagger: 0.05 }, 0.6);
      }

      // Subtitle — masked line rise
      if (e.sub) {
        if (window.SplitText) {
          this.split = SplitText.create(e.sub, { type: 'lines', mask: 'lines' });
          gsap.set(e.sub, { opacity: 1 });
          gsap.set(this.split.lines, { yPercent: 115 });
          tl.to(this.split.lines, {
            yPercent: 0, duration: 1.1, stagger: 0.1,
            onComplete: () => { if (this.split) { this.split.revert(); this.split = null; } },
          }, 0.75);
        } else {
          tl.to(e.sub, { opacity: 1, duration: 0.9 }, 0.75);
        }
      }

      // CTA
      if (e.cta) {
        tl.to(e.cta, { opacity: 1, y: 0, duration: 0.9, clearProps: 'transform' }, 1.0)
          .to(e.btnLine, { scaleX: 1, duration: 0.9, ease: 'expo.inOut', clearProps: 'transform' }, 1.1);
      }

      // Scroll cue
      if (e.scroll) {
        tl.to(e.scrollLine, { scaleY: 1, duration: 0.9, ease: 'expo.inOut' }, 1.2)
          .to(e.scrollDot, { opacity: 1, scale: 1, duration: 0.8, clearProps: 'transform,opacity' }, 1.7)
          .call(() => e.scroll.classList.add('is-looping'), null, 2.3);
      }
    }

    /* ------------------------------------------------------------ scroll */
    initScroll() {
      if (!this.opts.parallax || !window.ScrollTrigger) return;
      // Touch: native scroll runs on the compositor; JS-driven scroll transforms
      // would lag behind it and look jerky, so the hero stays still there.
      if (!this.SA.finePointer) return;
      const e = this.el;
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: this,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => { if (this.uniforms) this.uniforms.scroll = self.progress; },
        },
      });
      tl.to(e.mediaInner, { yPercent: 28, ease: 'none', duration: 1 }, 0)
        .to(e.content, { yPercent: -35, opacity: 0, ease: 'none', duration: 0.85 }, 0);
      const fade = [e.corners, e.scroll].filter(Boolean);
      if (fade.length) tl.to(fade, { autoAlpha: 0, ease: 'none', duration: 0.3 }, 0);
    }

    /* ------------------------------------------------------------ pointer */
    initPointer() {
      if (!this.SA.finePointer || this.destroyed) return;
      this.mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, h: 0, th: 0 };
      let moveTitle = null;
      if (this.opts.mouseParallax && this.el.title) {
        const tx = gsap.quickTo(this.el.title, 'x', { duration: 0.8, ease: 'power3.out' });
        const ty = gsap.quickTo(this.el.title, 'y', { duration: 0.8, ease: 'power3.out' });
        const sx = this.el.sub ? gsap.quickTo(this.el.sub, 'x', { duration: 0.9, ease: 'power3.out' }) : () => {};
        const sy = this.el.sub ? gsap.quickTo(this.el.sub, 'y', { duration: 0.9, ease: 'power3.out' }) : () => {};
        moveTitle = (dx, dy) => { tx(dx * -26); ty(dy * -14); sx(dx * -12); sy(dy * -7); };
      }
      const onMove = (ev) => {
        const r = this.getBoundingClientRect();
        const nx = (ev.clientX - r.left) / r.width;
        const ny = (ev.clientY - r.top) / r.height;
        this.mouse.tx = nx;
        this.mouse.ty = 1 - ny;
        this.mouse.th = 1;
        if (moveTitle) moveTitle(nx - 0.5, ny - 0.5);
      };
      const onLeave = () => {
        this.mouse.th = 0;
        if (moveTitle) moveTitle(0, 0);
      };
      this.addEventListener('pointermove', onMove, { passive: true });
      this.addEventListener('pointerleave', onLeave);
      this.cleanups.push(() => {
        this.removeEventListener('pointermove', onMove);
        this.removeEventListener('pointerleave', onLeave);
      });
    }

    /* ------------------------------------------------------------ WebGL */
    initGL() {
      const canvas = this.el.canvas;
      const img = this.el.img;
      if (!canvas || !img || !img.naturalWidth) return;
      let gl;
      try {
        gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
        if (!gl) return;

        const compile = (type, src) => {
          const sh = gl.createShader(type);
          gl.shaderSource(sh, src);
          gl.compileShader(sh);
          if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
          return sh;
        };
        const prog = gl.createProgram();
        gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
        gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
        gl.useProgram(prog);

        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
        const aPos = gl.getAttribLocation(prog, 'aPos');
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

        const names = ['uTex', 'uRes', 'uImg', 'uFocal', 'uTime', 'uMouse', 'uHover', 'uMist', 'uMouseStr', 'uScroll', 'uReveal', 'uRevealColor'];
        const loc = {};
        names.forEach((n) => (loc[n] = gl.getUniformLocation(prog, n)));

        this.gl = gl;
        this.glRes = { prog, buf, tex, loc };
        this.uniforms = { reveal: this.opts.intro ? 0 : 1, scroll: 0 };

        this.uploadTexture(); // throws on tainted (cross-origin) images → fallback

        gl.uniform1i(loc.uTex, 0);
        gl.uniform1f(loc.uMist, this.opts.mist);
        gl.uniform1f(loc.uMouseStr, this.opts.mouse);
        gl.uniform3fv(loc.uRevealColor, this.opts.revealColor);

        this.resizeGL();
        this.ro = new ResizeObserver(() => this.resizeGL());
        this.ro.observe(canvas);

        this.visible = true;
        this.io = new IntersectionObserver(([entry]) => { this.visible = entry.isIntersecting; });
        this.io.observe(this);

        this.onImgLoad = () => { try { this.uploadTexture(); } catch (_) { this.destroyGL(); } };
        img.addEventListener('load', this.onImgLoad);

        this.onLost = (ev) => { ev.preventDefault(); this.destroyGL(); };
        canvas.addEventListener('webglcontextlost', this.onLost);

        this.render = this.render.bind(this);
        gsap.ticker.add(this.render);
        this.render();
        this.classList.add('is-webgl');
      } catch (err) {
        console.warn('[SA Hero] WebGL disabled:', err && err.message);
        this.destroyGL();
      }
    }

    uploadTexture() {
      const { gl, glRes } = this;
      const img = this.el.img;
      if (!gl || !img.naturalWidth) return;
      gl.bindTexture(gl.TEXTURE_2D, glRes.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      gl.uniform2f(glRes.loc.uImg, img.naturalWidth, img.naturalHeight);
      const mobile = this.SA.mqMobile && this.SA.mqMobile.matches;
      const raw = (mobile ? this.dataset.focalMobile : this.dataset.focal) || '0.5,0.5';
      const [fx, fy] = raw.split(',').map((v) => parseFloat(v));
      gl.uniform2f(glRes.loc.uFocal, isNaN(fx) ? 0.5 : fx, isNaN(fy) ? 0.5 : 1 - fy);
    }

    resizeGL() {
      const { gl, glRes } = this;
      if (!gl) return;
      const c = this.el.canvas;
      const mobile = this.SA.mqMobile && this.SA.mqMobile.matches;
      // Soft, dreamy image: rendering below CSS resolution is invisible but much faster.
      const dpr = mobile ? 0.6 : 0.75;
      const w = Math.max(1, Math.round(c.clientWidth * dpr));
      const h = Math.max(1, Math.round(c.clientHeight * dpr));
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(glRes.loc.uRes, w, h);
    }

    render() {
      const { gl, glRes, uniforms } = this;
      if (!gl || !this.visible || document.hidden) return;
      // Touch devices: 30fps is plenty for slow mist and keeps scrolling smooth.
      if (!this.SA.finePointer && (this.skip = !this.skip)) return;
      const m = this.mouse;
      let mx = 0.5, my = 0.5, mh = 0;
      if (m) {
        m.x += (m.tx - m.x) * 0.16;
        m.y += (m.ty - m.y) * 0.16;
        m.h += (m.th - m.h) * 0.1;
        mx = m.x; my = m.y; mh = m.h;
      }
      const L = glRes.loc;
      gl.uniform1f(L.uTime, gsap.ticker.time);
      gl.uniform2f(L.uMouse, mx, my);
      gl.uniform1f(L.uHover, mh);
      gl.uniform1f(L.uScroll, uniforms.scroll);
      gl.uniform1f(L.uReveal, uniforms.reveal);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    destroyGL() {
      if (this.render && window.gsap) gsap.ticker.remove(this.render);
      this.ro && this.ro.disconnect();
      this.io && this.io.disconnect();
      if (this.el && this.el.img && this.onImgLoad) this.el.img.removeEventListener('load', this.onImgLoad);
      if (this.el && this.el.canvas && this.onLost) this.el.canvas.removeEventListener('webglcontextlost', this.onLost);
      if (this.gl && this.glRes) {
        const { gl, glRes } = this;
        gl.deleteTexture(glRes.tex);
        gl.deleteBuffer(glRes.buf);
        gl.deleteProgram(glRes.prog);
        const lose = gl.getExtension('WEBGL_lose_context');
        lose && lose.loseContext();
      }
      this.gl = null;
      this.glRes = null;
      this.uniforms = null;
      this.classList.remove('is-webgl');
      // If WebGL dies mid-intro, make sure the plain image is visible.
      if (this.el && this.el.media && window.gsap) gsap.set(this.el.media, { opacity: 1 });
    }
  }

  customElements.define('sa-hero', SAHero);
}
