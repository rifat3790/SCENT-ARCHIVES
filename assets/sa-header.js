/* ==========================================================================
   SA · Header — sticky / hide-on-scroll, mobile menu, bag count, intro
   ========================================================================== */
if (!customElements.get('sa-header')) {
  class SAHeader extends HTMLElement {
    connectedCallback() {
      this.SA = window.SA || {};
      this.bar = this.querySelector('.sa-header__bar');
      this.burger = this.querySelector('.sa-header__burger');
      this.menu = this.querySelector('.sa-menu');
      this.sticky = this.dataset.sticky;
      this.isOpen = false;
      this.lastY = window.scrollY;
      this.cleanups = [];

      this.updateHeight();
      if ('ResizeObserver' in window) {
        this.ro = new ResizeObserver(() => this.updateHeight());
        this.ro.observe(this.bar);
      }

      // Scroll state
      const handle = (y) => this.onScroll(y);
      if (this.SA.onScroll) {
        this.cleanups.push(this.SA.onScroll(handle));
      } else {
        const fn = () => handle(window.scrollY);
        window.addEventListener('scroll', fn, { passive: true });
        this.cleanups.push(() => window.removeEventListener('scroll', fn));
      }
      this.onScroll(window.scrollY);

      // Mobile menu
      this.onBurger = () => (this.isOpen ? this.closeMenu() : this.openMenu());
      this.burger && this.burger.addEventListener('click', this.onBurger);
      this.onKey = (e) => { if (e.key === 'Escape' && this.isOpen) { this.closeMenu(); this.burger.focus(); } };
      document.addEventListener('keydown', this.onKey);
      this.menu && this.menu.addEventListener('click', (e) => {
        if (e.target.closest('a[href]')) this.closeMenu();
      });
      const bp = parseInt(this.dataset.breakpoint, 10) || 768;
      this.mq = window.matchMedia(`(min-width: ${bp}px)`);
      this.onMq = (e) => { if (e.matches && this.isOpen) this.closeMenu(); };
      this.mq.addEventListener ? this.mq.addEventListener('change', this.onMq) : this.mq.addListener(this.onMq);

      // Bag → cart drawer
      this.querySelectorAll('[data-sa-bag]').forEach((link) => {
        link.addEventListener('click', (e) => {
          const drawer = document.querySelector('m-cart-drawer');
          const useDrawer = window.MinimogSettings && window.MinimogSettings.enable_cart_drawer;
          if (drawer && useDrawer && typeof drawer.open === 'function') {
            e.preventDefault();
            if (this.isOpen) this.closeMenu();
            drawer.open(link);
          }
        });
      });

      // Live cart count
      if (window.MinimogEvents && window.MinimogTheme && MinimogTheme.pubSubEvents) {
        const unsub = MinimogEvents.subscribe(MinimogTheme.pubSubEvents.cartUpdate, (ev) => {
          if (ev && ev.cart && typeof ev.cart.item_count === 'number') this.setCount(ev.cart.item_count);
          else this.refreshCount();
        });
        if (typeof unsub === 'function') this.cleanups.push(unsub);
      }
      this.onCartRefresh = () => this.refreshCount();
      document.addEventListener('cart:refresh', this.onCartRefresh);

      this.intro();
    }

    disconnectedCallback() {
      this.cleanups.forEach((fn) => fn && fn());
      this.ro && this.ro.disconnect();
      document.removeEventListener('keydown', this.onKey);
      document.removeEventListener('cart:refresh', this.onCartRefresh);
      if (this.mq) this.mq.removeEventListener ? this.mq.removeEventListener('change', this.onMq) : this.mq.removeListener(this.onMq);
      if (this.isOpen && this.SA.lock) this.SA.lock(false);
    }

    updateHeight() {
      const h = Math.round(this.bar.getBoundingClientRect().height);
      if (h) document.documentElement.style.setProperty('--sa-header-height', `${h}px`);
    }

    onScroll(y) {
      const h = this.bar.offsetHeight || 80;
      this.classList.toggle('is-scrolled', y > 10);
      if (this.sticky === 'scroll_up' && !this.isOpen) {
        const delta = y - this.lastY;
        if (y > h * 2 && delta > 3) this.classList.add('is-hidden');
        else if (delta < -3 || y <= h) this.classList.remove('is-hidden');
      }
      this.lastY = y;
    }

    openMenu() {
      if (!this.menu) return;
      this.isOpen = true;
      this.classList.add('is-menu-open');
      this.classList.remove('is-hidden');
      this.menu.removeAttribute('inert');
      this.menu.setAttribute('aria-hidden', 'false');
      this.burger.setAttribute('aria-expanded', 'true');
      this.SA.lock ? this.SA.lock(true) : document.documentElement.classList.add('sa-lock');
      clearTimeout(this.focusTimer);
      this.focusTimer = setTimeout(() => {
        const first = this.menu.querySelector('a[href], summary');
        first && first.focus({ preventScroll: true });
      }, 450);
    }

    closeMenu() {
      if (!this.menu) return;
      this.isOpen = false;
      this.classList.remove('is-menu-open');
      this.menu.setAttribute('inert', '');
      this.menu.setAttribute('aria-hidden', 'true');
      this.burger.setAttribute('aria-expanded', 'false');
      this.SA.lock ? this.SA.lock(false) : document.documentElement.classList.remove('sa-lock');
      clearTimeout(this.focusTimer);
    }

    refreshCount() {
      const root = (window.Shopify && Shopify.routes && Shopify.routes.root) || '/';
      fetch(`${root}cart.js`, { headers: { Accept: 'application/json' } })
        .then((r) => r.json())
        .then((cart) => this.setCount(cart.item_count))
        .catch(() => {});
    }

    setCount(n) {
      const pad = this.dataset.pad === 'true';
      const text = pad && n < 10 ? `0${n}` : String(n);
      this.querySelectorAll('[data-sa-cart-count]').forEach((el) => {
        if (el.textContent === text) return;
        el.textContent = text;
        if (this.SA.enabled) {
          gsap.fromTo(el, { yPercent: 70, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.7, ease: 'expo.out' });
        }
      });
      const bag = this.querySelector('[data-sa-bag]');
      if (bag) bag.setAttribute('aria-label', bag.getAttribute('aria-label').replace(/\(\d+\)/, `(${n})`));
    }

    intro() {
      const items = this.querySelectorAll('[data-sa-h-intro]');
      if (!this.SA.enabled || !items.length) return;

      gsap.set(items, { opacity: 0, y: -14 });
      let played = false;
      const play = () => {
        if (played) return;
        played = true;
        gsap.to(items, {
          opacity: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.05,
          clearProps: 'opacity,transform',
        });
      };

      const hero = document.querySelector('sa-hero, sa-page-hero');
      if (hero && !this.SA.designMode) {
        document.addEventListener('sa:hero-intro', play, { once: true });
        setTimeout(play, 1800);
      } else {
        requestAnimationFrame(play);
      }
    }
  }
  customElements.define('sa-header', SAHeader);
}
