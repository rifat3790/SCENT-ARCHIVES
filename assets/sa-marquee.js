/* SA · Marquee (sections/sa-marquee.liquid)
   Syncs exact loop speed after font layout, clones pairs for ultrawide screens,
   applies smooth hover deceleration + optional scroll momentum via WAAPI. */
(() => {
  'use strict';

  function initMarquee(sec) {
    if (!sec) return;
    destroyMarquee(sec);

    var viewport = sec.querySelector('.sa-mq__viewport');
    var track = sec.querySelector('.sa-mq__track');
    var primary = sec.querySelector('.sa-mq__group[data-sa-mq-primary]');
    var clone = sec.querySelector('.sa-mq__group[aria-hidden="true"]');
    if (!viewport || !track || !primary || !clone) return;

    var SA = window.SA;
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var cleanups = [];

    if (!primary.dataset.baseHtml) {
      primary.dataset.baseHtml = primary.innerHTML;
    }

    var speedDesktop = parseFloat(sec.dataset.speed) || 55;
    var speedMobile = parseFloat(sec.dataset.speedMobile) || 40;
    var pauseOnHover = sec.dataset.pauseHover === 'true';
    var scrollBoost = sec.dataset.scrollBoost === 'true';

    function measureAndSync() {
      if (reduced) return;

      /* Ensure primary group comfortably exceeds 1.15x viewport so seamless 50% wrap has 0 gap */
      primary.innerHTML = primary.dataset.baseHtml;
      var unitCount = Math.max(1, primary.children.length);
      var vw = viewport.clientWidth || window.innerWidth;
      var pw = primary.getBoundingClientRect().width;
      var safety = 0;
      while (pw > 0 && pw < vw * 1.15 && safety < 16) {
        var wrapper = document.createElement('div');
        wrapper.innerHTML = primary.dataset.baseHtml;
        while (wrapper.firstElementChild) {
          primary.appendChild(wrapper.firstElementChild);
        }
        pw = primary.getBoundingClientRect().width;
        safety++;
      }

      /* Keep clone exact twin of primary */
      clone.innerHTML = primary.innerHTML;
      pw = primary.getBoundingClientRect().width;
      if (pw > 0) {
        var isMob = window.innerWidth <= 1023;
        var basePxPerSec = isMob
          ? speedMobile * Math.min(1.38, Math.max(0.75, vw / 390))
          : speedDesktop * Math.min(1, vw / 1920);
        var dur = Math.max(8, pw / Math.max(15, basePxPerSec));
        track.style.setProperty('--sa-mq-dur', dur.toFixed(3) + 's');
      }
      return unitCount;
    }

    /* Smooth WAAPI playbackRate control (hover ease + scroll velocity pulse) */
    var targetRate = 1;
    var currentRate = 1;
    var hoverFactor = 1;
    var scrollBonus = 0;
    var rateRaf = 0;

    function getCssAnim() {
      if (typeof track.getAnimations !== 'function') return null;
      var anims = track.getAnimations();
      return anims && anims[0] ? anims[0] : null;
    }

    function stepRate() {
      var anim = getCssAnim();
      targetRate = Math.max(0, hoverFactor * (1 + scrollBonus));
      currentRate += (targetRate - currentRate) * 0.14;
      scrollBonus *= 0.88;
      if (Math.abs(scrollBonus) < 0.005) scrollBonus = 0;

      if (anim) {
        try { anim.playbackRate = currentRate; } catch (e) {}
      }

      if (Math.abs(targetRate - currentRate) > 0.004 || scrollBonus > 0.005) {
        rateRaf = requestAnimationFrame(stepRate);
      } else {
        currentRate = targetRate;
        if (anim) {
          try { anim.playbackRate = currentRate; } catch (e) {}
        }
        rateRaf = 0;
      }
    }

    function nudgeRate() {
      if (!rateRaf && !reduced) {
        rateRaf = requestAnimationFrame(stepRate);
      }
    }

    /* Fallback if getAnimations is unsupported */
    if (typeof track.getAnimations !== 'function') {
      sec.classList.add('sa-mq--css-hover');
    } else if (pauseOnHover) {
      var onEnter = function () { hoverFactor = 0.08; nudgeRate(); };
      var onLeave = function () { hoverFactor = 1; nudgeRate(); };
      sec.addEventListener('pointerenter', onEnter);
      sec.addEventListener('pointerleave', onLeave);
      cleanups.push(function () {
        sec.removeEventListener('pointerenter', onEnter);
        sec.removeEventListener('pointerleave', onLeave);
      });
    }

    if (scrollBoost && SA && typeof SA.onScroll === 'function' && !reduced) {
      var offScroll = SA.onScroll(function (info) {
        if (!info) return;
        var v = Math.abs(info.velocity || 0);
        if (v > 0.05) {
          scrollBonus = Math.min(0.85, v * 0.045);
          nudgeRate();
        }
      });
      if (typeof offScroll === 'function') cleanups.push(offScroll);
    }

    /* Sync once fonts are ready and on container width change */
    var lastWidth = 0;
    var roTimer = 0;
    function syncSafe() {
      var curW = viewport.clientWidth;
      if (curW > 0 && curW !== lastWidth) {
        lastWidth = curW;
        measureAndSync();
      }
    }

    if (SA && typeof SA.fontsReady === 'function') {
      SA.fontsReady(function () {
        lastWidth = 0;
        syncSafe();
      });
    } else if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        lastWidth = 0;
        syncSafe();
      });
    } else {
      syncSafe();
    }

    if (typeof ResizeObserver !== 'undefined') {
      var ro = new ResizeObserver(function () {
        clearTimeout(roTimer);
        roTimer = setTimeout(syncSafe, 120);
      });
      ro.observe(viewport);
      cleanups.push(function () {
        clearTimeout(roTimer);
        ro.disconnect();
      });
    }

    cleanups.push(function () {
      if (rateRaf) cancelAnimationFrame(rateRaf);
      rateRaf = 0;
    });

    sec.__saMqClean = function () {
      cleanups.forEach(function (fn) { fn(); });
    };
  }

  function destroyMarquee(sec) {
    if (sec && typeof sec.__saMqClean === 'function') {
      sec.__saMqClean();
      sec.__saMqClean = null;
    }
  }

  function initAll() {
    document.querySelectorAll('[data-sa-marquee]').forEach(initMarquee);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll, { once: true });
  } else {
    initAll();
  }

  document.addEventListener('shopify:section:load', function (e) {
    var sec = e.target && e.target.querySelector && e.target.querySelector('[data-sa-marquee]');
    if (sec) initMarquee(sec);
  });

  document.addEventListener('shopify:section:unload', function (e) {
    var sec = e.target && e.target.querySelector && e.target.querySelector('[data-sa-marquee]');
    if (sec) destroyMarquee(sec);
  });
})();
