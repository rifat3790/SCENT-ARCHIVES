/* ==========================================================================
   SA · Product (sections/sa-product.liquid)
   Gallery slider (arrows, bars, counter, swipe, variant media jump),
   zero-padded quantity stepper, variant sync, Minimog AJAX Add-to-Bag,
   and smoothly animated accordions.
   ========================================================================== */
(() => {
  if (customElements.get('sa-product')) return;

  const pad2 = (n) => (n < 10 ? `0${n}` : `${n}`);

  class SAProduct extends HTMLElement {
    connectedCallback() {
      this.cleanups = [];
      this.initGallery();
      this.initQty();
      this.initVariants();
      this.initAddToBag();
      this.initAccordions();
      this.initSticky();
    }

    disconnectedCallback() {
      this.cleanups?.forEach((fn) => fn());
      this.cleanups = [];
    }

    initGallery() {
      const frame = this.querySelector('[data-sa-pd-gallery]');
      const track = this.querySelector('[data-sa-pd-slides]');
      const slides = this.querySelectorAll('[data-sa-pd-slide]');
      const total = slides.length;
      if (!frame || !track || total <= 1) return;

      const prevBtn = this.querySelector('[data-sa-pd-prev]');
      const nextBtn = this.querySelector('[data-sa-pd-next]');
      const barBtns = Array.from(this.querySelectorAll('[data-sa-pd-bar]'));
      const counter = this.querySelector('[data-sa-pd-counter]');

      let index = 0;

      const goTo = (nextIdx, instant = false) => {
        index = ((nextIdx % total) + total) % total;
        if (instant) {
          const prevTransition = track.style.transition;
          track.style.transition = 'none';
          track.style.transform = `translate3d(-${index * 100}%, 0, 0)`;
          track.offsetHeight;
          track.style.transition = prevTransition || '';
        } else {
          track.style.transform = `translate3d(-${index * 100}%, 0, 0)`;
        }

        barBtns.forEach((btn, i) => {
          const active = i === index;
          btn.classList.toggle('is-active', active);
          if (active) btn.setAttribute('aria-current', 'true');
          else btn.removeAttribute('aria-current');
        });

        if (counter) {
          counter.textContent = `${pad2(index + 1)} / ${pad2(total)}`;
        }
      };

      this.goToMediaId = (mediaId) => {
        if (!mediaId) return;
        const targetStr = String(mediaId);
        for (let i = 0; i < total; i++) {
          if (slides[i].dataset.mediaId === targetStr) {
            goTo(i);
            break;
          }
        }
      };

      const onPrev = () => goTo(index - 1);
      const onNext = () => goTo(index + 1);
      if (prevBtn) {
        prevBtn.addEventListener('click', onPrev);
        this.cleanups.push(() => prevBtn.removeEventListener('click', onPrev));
      }
      if (nextBtn) {
        nextBtn.addEventListener('click', onNext);
        this.cleanups.push(() => nextBtn.removeEventListener('click', onNext));
      }

      barBtns.forEach((btn, i) => {
        const onBar = () => goTo(i);
        btn.addEventListener('click', onBar);
        this.cleanups.push(() => btn.removeEventListener('click', onBar));
      });

      const onKey = (e) => {
        if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(index - 1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); goTo(index + 1); }
      };
      frame.addEventListener('keydown', onKey);
      this.cleanups.push(() => frame.removeEventListener('keydown', onKey));

      // Pointer swipe / drag support (touch & desktop mouse)
      let startX = 0;
      let startY = 0;
      let dragging = false;
      let pointerId = null;

      const onDown = (e) => {
        if (e.target.closest('button')) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        startX = e.clientX;
        startY = e.clientY;
        dragging = true;
        pointerId = e.pointerId;
      };

      const onUp = (e) => {
        if (!dragging || e.pointerId !== pointerId) return;
        dragging = false;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.15) {
          goTo(dx < 0 ? index + 1 : index - 1);
        }
      };

      const onCancel = () => { dragging = false; };
      frame.addEventListener('pointerdown', onDown, { passive: true });
      window.addEventListener('pointerup', onUp, { passive: true });
      window.addEventListener('pointercancel', onCancel, { passive: true });
      this.cleanups.push(() => {
        frame.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onCancel);
      });
    }

    initQty() {
      const minusBtn = this.querySelector('[data-sa-pd-qty-minus]');
      const plusBtn = this.querySelector('[data-sa-pd-qty-plus]');
      const valEl = this.querySelector('[data-sa-pd-qty-val]');
      const inputEl = this.querySelector('[data-sa-pd-qty-input]');
      if (!minusBtn || !plusBtn || !valEl || !inputEl) return;

      let qty = Math.max(1, parseInt(inputEl.value, 10) || 1);

      const sync = () => {
        inputEl.value = String(qty);
        valEl.textContent = pad2(qty);
        minusBtn.disabled = qty <= 1;
      };

      const onMinus = () => {
        if (qty > 1) {
          qty -= 1;
          sync();
        }
      };
      const onPlus = () => {
        qty = Math.min(99, qty + 1);
        sync();
      };

      sync();
      minusBtn.addEventListener('click', onMinus);
      plusBtn.addEventListener('click', onPlus);
      this.cleanups.push(() => {
        minusBtn.removeEventListener('click', onMinus);
        plusBtn.removeEventListener('click', onPlus);
      });
    }

    initVariants() {
      const dataEl = this.querySelector('[data-sa-pd-variants-json]');
      const optionGroups = Array.from(this.querySelectorAll('[data-sa-pd-opt-group]'));
      if (!dataEl || !optionGroups.length) return;

      let variants = [];
      try {
        variants = JSON.parse(dataEl.textContent || '[]');
      } catch (e) {
        return;
      }
      if (!variants.length) return;

      const idInput = this.querySelector('input[name="id"]');
      const priceEl = this.querySelector('[data-sa-pd-price]');
      const atcBtn = this.querySelector('[data-sa-pd-atc]');
      const atcLabel = atcBtn?.querySelector('.sa-pd__btn-label');

      const update = () => {
        const selected = optionGroups.map((grp) => {
          const active = grp.querySelector('.sa-pd__opt-btn.is-active');
          return active ? active.dataset.optVal : '';
        });

        const match = variants.find((v) =>
          v.options.every((opt, i) => opt === selected[i])
        );

        if (!match) {
          if (atcBtn) atcBtn.disabled = true;
          if (atcLabel) atcLabel.textContent = atcBtn.dataset.unavailableLabel || 'Unavailable';
          return;
        }

        if (idInput) idInput.value = String(match.id);
        if (priceEl && match.priceFormatted) priceEl.textContent = match.priceFormatted;

        if (atcBtn && atcLabel) {
          atcBtn.disabled = !match.available;
          atcLabel.textContent = match.available
            ? (atcBtn.dataset.addLabel || 'ADD TO BAG')
            : (atcBtn.dataset.soldoutLabel || 'SOLD OUT');
        }

        if (match.mediaId && typeof this.goToMediaId === 'function') {
          this.goToMediaId(match.mediaId);
        }

        if (this.dataset.historyState === 'true' && window.history?.replaceState) {
          try {
            const url = new URL(window.location.href);
            url.searchParams.set('variant', String(match.id));
            window.history.replaceState({}, '', url.toString());
          } catch (e) {}
        }
      };

      optionGroups.forEach((grp) => {
        const btns = Array.from(grp.querySelectorAll('.sa-pd__opt-btn'));
        btns.forEach((btn) => {
          const onPick = () => {
            btns.forEach((b) => {
              const isAct = b === btn;
              b.classList.toggle('is-active', isAct);
              b.setAttribute('aria-pressed', isAct ? 'true' : 'false');
            });
            update();
          };
          btn.addEventListener('click', onPick);
          this.cleanups.push(() => btn.removeEventListener('click', onPick));
        });
      });
    }

    initAddToBag() {
      const form = this.querySelector('[data-sa-pd-form]');
      if (!form) return;

      const btn = form.querySelector('[data-sa-pd-atc]');
      const feedback = form.querySelector('[data-sa-pd-feedback]');

      const openDrawer = (triggerEl) => {
        const drawer = document.querySelector('m-cart-drawer');
        if (drawer && typeof drawer.open === 'function') {
          drawer.open(triggerEl);
          return true;
        }
        return false;
      };

      const emitCartUpdate = (payload, variantId) => {
        if (window.MinimogEvents && window.MinimogTheme?.pubSubEvents) {
          window.MinimogEvents.emit(window.MinimogTheme.pubSubEvents.cartUpdate, {
            cart: payload,
            productVariantId: variantId,
          });
        }
        document.dispatchEvent(new CustomEvent('product-ajax:added', { detail: { product: payload } }));
      };

      const onSubmit = (ev) => {
        ev.preventDefault();
        if (feedback) feedback.textContent = '';

        const variantInput = form.querySelector('input[name="id"]');
        const variantId = variantInput ? variantInput.value.trim() : '';
        if (!variantId) {
          if (feedback) feedback.textContent = form.dataset.missingMsg || 'Please select an available variant.';
          return;
        }

        if (btn && (btn.disabled || btn.classList.contains('is-loading'))) return;
        if (btn) {
          btn.classList.add('is-loading');
          btn.setAttribute('aria-busy', 'true');
        }

        const routes = (window.MinimogSettings && window.MinimogSettings.routes) || {};
        const addUrl = routes.cart_add_url || '/cart/add.js';

        const sections = [];
        document.documentElement.dispatchEvent(
          new CustomEvent('cart:grouped-sections', { bubbles: true, detail: { sections } })
        );
        if (sections.indexOf('cart-drawer') === -1) sections.push('cart-drawer');
        if (sections.indexOf('cart-count') === -1) sections.push('cart-count');

        const formData = new FormData(form);
        formData.append('sections', sections.join(','));
        formData.append('sections_url', window.location.pathname);

        fetch(addUrl, {
          method: 'POST',
          headers: { 'X-Requested-With': 'XMLHttpRequest', Accept: 'application/javascript' },
          body: formData,
        })
          .then((res) => res.json().then((json) => {
            if (!res.ok || json.status) throw json;
            return json;
          }))
          .then((cartPayload) => {
            if (cartPayload.sections && cartPayload.sections['cart-drawer']) {
              emitCartUpdate(cartPayload, variantId);
              openDrawer(btn);
            } else {
              document.dispatchEvent(new CustomEvent('cart:refresh', { detail: { open: true } }));
              openDrawer(btn);
            }
          })
          .catch((err) => {
            const msg = (err && (err.description || err.message)) ||
              window.MinimogStrings?.cartError ||
              'Unable to add item to bag.';
            if (window.MinimogEvents && window.MinimogTheme?.pubSubEvents) {
              window.MinimogEvents.emit(window.MinimogTheme.pubSubEvents.cartError, {
                source: 'sa-product',
                productVariantId: variantId,
                errors: msg,
                message: (err && err.message) || msg,
              });
            }
            if (feedback) feedback.textContent = msg;
          })
          .finally(() => {
            if (btn) {
              btn.classList.remove('is-loading');
              btn.removeAttribute('aria-busy');
            }
          });
      };

      form.addEventListener('submit', onSubmit);
      this.cleanups.push(() => form.removeEventListener('submit', onSubmit));
    }

    initAccordions() {
      const items = Array.from(this.querySelectorAll('[data-sa-pd-acc-item]'));
      if (!items.length) return;
      const singleOpen = this.dataset.singleAccordion === 'true';

      const setPanelState = (item, open, instant = false) => {
        const trigger = item.querySelector('[data-sa-pd-acc-btn]');
        const panel = item.querySelector('[data-sa-pd-acc-panel]');
        if (!trigger || !panel) return;

        item.classList.toggle('is-open', open);
        trigger.setAttribute('aria-expanded', open ? 'true' : 'false');

        if (instant || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          panel.style.height = '';
          panel.style.opacity = '';
          panel.hidden = !open;
          return;
        }

        if (panel._saEndHandler) {
          panel.removeEventListener('transitionend', panel._saEndHandler);
          panel._saEndHandler = null;
        }
        if (panel._saTimer) {
          clearTimeout(panel._saTimer);
          panel._saTimer = null;
        }

        if (open) {
          panel.hidden = false;
          panel.style.height = '0px';
          panel.style.opacity = '0';
          panel.offsetHeight;
          const targetH = panel.scrollHeight;
          panel.style.height = `${targetH}px`;
          panel.style.opacity = '1';
          const finalizeOpen = () => {
            if (panel._saEndHandler) {
              panel.removeEventListener('transitionend', panel._saEndHandler);
              panel._saEndHandler = null;
            }
            if (panel._saTimer) {
              clearTimeout(panel._saTimer);
              panel._saTimer = null;
            }
            if (item.classList.contains('is-open')) {
              panel.style.height = '';
            }
            if (window.ScrollTrigger && typeof window.ScrollTrigger.refresh === 'function') {
              window.ScrollTrigger.refresh();
            }
          };
          const onEnd = (e) => {
            if (e.target !== panel || e.propertyName !== 'height') return;
            finalizeOpen();
          };
          panel._saEndHandler = onEnd;
          panel.addEventListener('transitionend', onEnd);
          panel._saTimer = setTimeout(finalizeOpen, 480);
        } else {
          const curH = panel.scrollHeight;
          panel.style.height = `${curH}px`;
          panel.style.opacity = '1';
          panel.offsetHeight;
          panel.style.height = '0px';
          panel.style.opacity = '0';
          const finalizeClose = () => {
            if (panel._saEndHandler) {
              panel.removeEventListener('transitionend', panel._saEndHandler);
              panel._saEndHandler = null;
            }
            if (panel._saTimer) {
              clearTimeout(panel._saTimer);
              panel._saTimer = null;
            }
            if (!item.classList.contains('is-open')) {
              panel.hidden = true;
              panel.style.height = '';
              panel.style.opacity = '';
            }
            if (window.ScrollTrigger && typeof window.ScrollTrigger.refresh === 'function') {
              window.ScrollTrigger.refresh();
            }
          };
          const onEnd = (e) => {
            if (e.target !== panel || e.propertyName !== 'height') return;
            finalizeClose();
          };
          panel._saEndHandler = onEnd;
          panel.addEventListener('transitionend', onEnd);
          panel._saTimer = setTimeout(finalizeClose, 480);
        }
      };

      items.forEach((item) => {
        const trigger = item.querySelector('[data-sa-pd-acc-btn]');
        if (!trigger) return;
        const onClick = () => {
          const isOpen = item.classList.contains('is-open');
          if (!isOpen && singleOpen) {
            items.forEach((other) => {
              if (other !== item && other.classList.contains('is-open')) {
                setPanelState(other, false);
              }
            });
          }
          setPanelState(item, !isOpen);
        };
        trigger.addEventListener('click', onClick);
        this.cleanups.push(() => trigger.removeEventListener('click', onClick));
      });
    }

    initSticky() {
      if (!this.classList.contains('sa-pd--sticky')) return;
      const wrap = this.querySelector('.sa-pd__wrap');
      const galCol = this.querySelector('.sa-pd__gallery-col');
      const infoCol = this.querySelector('.sa-pd__info-col');
      if (!wrap || !galCol || !infoCol) return;

      const mq = window.matchMedia('(min-width: 1024px)');
      const headerEl = document.querySelector('sa-header, .sa-header');
      const headerBar = headerEl ? headerEl.querySelector('.sa-header__bar') : document.querySelector('.sa-header__bar');
      let rafId = 0;

      const calcColTop = (colH, vh, headerVisible, headerBottom, baseGap) => {
        const safeClear = headerVisible ? headerBottom + 18 : 20;
        const preferredTop = Math.max(safeClear, baseGap);
        const maxBottomFit = vh - colH - 24;
        return Math.round(Math.max(safeClear, Math.min(preferredTop, maxBottomFit)));
      };

      const update = () => {
        rafId = 0;
        if (!mq.matches) {
          this.style.removeProperty('--sa-pd-sticky-top-gal');
          this.style.removeProperty('--sa-pd-sticky-top-info');
          return;
        }
        const vh = window.innerHeight || document.documentElement.clientHeight || 900;
        const wrapPt = parseFloat(getComputedStyle(wrap).paddingTop) || 44;
        const baseGap = Math.max(24, Math.round(wrapPt));
        const headerRect = headerBar ? headerBar.getBoundingClientRect() : null;
        const headerVisible = Boolean(
          headerBar &&
          headerRect &&
          headerRect.height > 0 &&
          headerRect.bottom > 8 &&
          !(headerEl && headerEl.classList.contains('is-hidden'))
        );
        const headerBottom = headerVisible ? Math.max(0, headerRect.bottom) : 0;

        const galTop = calcColTop(galCol.offsetHeight, vh, headerVisible, headerBottom, baseGap);
        const infoTop = calcColTop(infoCol.offsetHeight, vh, headerVisible, headerBottom, baseGap);
        this.style.setProperty('--sa-pd-sticky-top-gal', `${galTop}px`);
        this.style.setProperty('--sa-pd-sticky-top-info', `${infoTop}px`);
      };

      const scheduleUpdate = () => {
        if (!rafId) rafId = requestAnimationFrame(update);
      };

      update();
      window.addEventListener('resize', scheduleUpdate, { passive: true });
      if (typeof mq.addEventListener === 'function') mq.addEventListener('change', scheduleUpdate);
      else mq.addListener(scheduleUpdate);

      let ro = null;
      if ('ResizeObserver' in window) {
        ro = new ResizeObserver(scheduleUpdate);
        ro.observe(galCol);
        ro.observe(infoCol);
        ro.observe(wrap);
        if (headerBar) ro.observe(headerBar);
      }

      let mo = null;
      if (headerEl && 'MutationObserver' in window) {
        mo = new MutationObserver(scheduleUpdate);
        mo.observe(headerEl, { attributes: true, attributeFilter: ['class'] });
      }

      this.cleanups.push(() => {
        if (rafId) cancelAnimationFrame(rafId);
        window.removeEventListener('resize', scheduleUpdate);
        if (typeof mq.removeEventListener === 'function') mq.removeEventListener('change', scheduleUpdate);
        else mq.removeListener(scheduleUpdate);
        ro?.disconnect();
        mo?.disconnect();
      });
    }
  }

  customElements.define('sa-product', SAProduct);
})();
