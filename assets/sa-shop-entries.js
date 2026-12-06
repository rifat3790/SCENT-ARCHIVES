/* SA · Shop entries (sections/sa-shop-entries.liquid)
   Minimog AJAX Add-to-Bag -> cart:grouped-sections -> MinimogEvents cartUpdate -> open m-cart-drawer.
   Scroll & typography motion is driven declaratively by assets/sa-motion.js. */
(() => {
  'use strict';

  function emitCartUpdate(cartPayload, variantId) {
    if (window.MinimogEvents && window.MinimogTheme && window.MinimogTheme.pubSubEvents) {
      window.MinimogEvents.emit(window.MinimogTheme.pubSubEvents.cartUpdate, {
        cart: cartPayload,
        productVariantId: variantId,
      });
    }
    document.dispatchEvent(
      new CustomEvent('product-ajax:added', {
        detail: { product: cartPayload },
      })
    );
  }

  function openCartDrawer(triggerEl) {
    var drawer = document.querySelector('m-cart-drawer');
    if (drawer && typeof drawer.open === 'function') {
      drawer.open(triggerEl);
      return true;
    }
    return false;
  }

  function refreshFallbackCart(triggerEl) {
    document.dispatchEvent(
      new CustomEvent('cart:refresh', {
        detail: { open: true },
      })
    );
    openCartDrawer(triggerEl);
  }

  function initEntriesSection(sec) {
    if (!sec) return;
    destroyEntriesSection(sec);

    var cleanups = [];
    var forms = sec.querySelectorAll('.sa-se__form[data-sa-atc-form]');
    forms.forEach(function (form) {
      var onSubmit = function (ev) {
        ev.preventDefault();

        var btn = form.querySelector('.sa-se__btn--primary');
        var body = form.closest('.sa-se__body');
        var feedback = body ? body.querySelector('.sa-se__feedback') : null;
        if (feedback) feedback.textContent = '';

        var variantInput = form.querySelector('input[name="id"]');
        var variantId = variantInput ? variantInput.value.trim() : '';

        if (!variantId) {
          if (feedback) {
            feedback.textContent = form.dataset.missingMsg || 'Please assign a product in Theme Editor to enable Add to Bag.';
          }
          return;
        }

        if (btn && (btn.disabled || btn.classList.contains('is-loading'))) return;

        if (btn) {
          btn.classList.add('is-loading');
          btn.setAttribute('aria-busy', 'true');
        }

        var settings = window.MinimogSettings || {};
        var routes = settings.routes || {};
        var addUrl = routes.cart_add_url || '/cart/add.js';

        var sectionsToBundle = [];
        document.documentElement.dispatchEvent(
          new CustomEvent('cart:grouped-sections', {
            bubbles: true,
            detail: { sections: sectionsToBundle },
          })
        );
        if (sectionsToBundle.indexOf('cart-drawer') === -1) sectionsToBundle.push('cart-drawer');
        if (sectionsToBundle.indexOf('cart-count') === -1) sectionsToBundle.push('cart-count');

        var formData = new FormData(form);
        formData.append('sections', sectionsToBundle.join(','));
        formData.append('sections_url', window.location.pathname);

        fetch(addUrl, {
          method: 'POST',
          headers: {
            'X-Requested-With': 'XMLHttpRequest',
            Accept: 'application/javascript',
          },
          body: formData,
        })
          .then(function (res) {
            return res.json().then(function (json) {
              if (!res.ok || json.status) {
                throw json;
              }
              return json;
            });
          })
          .then(function (cartPayload) {
            if (cartPayload.sections && cartPayload.sections['cart-drawer']) {
              emitCartUpdate(cartPayload, variantId);
              openCartDrawer(btn);
            } else {
              refreshFallbackCart(btn);
            }
          })
          .catch(function (err) {
            var msg = (err && (err.description || err.message)) || (window.MinimogStrings && window.MinimogStrings.cartError) || 'Unable to add item to bag.';
            if (window.MinimogEvents && window.MinimogTheme && window.MinimogTheme.pubSubEvents) {
              window.MinimogEvents.emit(window.MinimogTheme.pubSubEvents.cartError, {
                source: 'sa-shop-entries',
                productVariantId: variantId,
                errors: msg,
                message: (err && err.message) || msg,
              });
            }
            if (feedback) {
              feedback.textContent = msg;
            }
          })
          .finally(function () {
            if (btn) {
              btn.classList.remove('is-loading');
              btn.removeAttribute('aria-busy');
            }
          });
      };

      form.addEventListener('submit', onSubmit);
      cleanups.push(function () {
        form.removeEventListener('submit', onSubmit);
      });
    });

    if (cleanups.length) {
      sec.__saEntriesClean = function () {
        cleanups.forEach(function (fn) { fn(); });
      };
    }
  }

  function destroyEntriesSection(sec) {
    if (sec && typeof sec.__saEntriesClean === 'function') {
      sec.__saEntriesClean();
      sec.__saEntriesClean = null;
    }
  }

  function initAll() {
    document.querySelectorAll('[data-sa-entries-section]').forEach(initEntriesSection);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll, { once: true });
  } else {
    initAll();
  }

  document.addEventListener('shopify:section:load', function (e) {
    var sec = e.target && e.target.querySelector && e.target.querySelector('[data-sa-entries-section]');
    if (sec) initEntriesSection(sec);
  });

  document.addEventListener('shopify:section:unload', function (e) {
    var sec = e.target && e.target.querySelector && e.target.querySelector('[data-sa-entries-section]');
    if (sec) destroyEntriesSection(sec);
  });
})();
