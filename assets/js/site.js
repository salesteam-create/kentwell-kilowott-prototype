/* =========================================================
   Kentwell Hall — concept redesign
   Motion layer: Lenis smooth scroll + GSAP ScrollTrigger.
   Every scroll-driven chapter degrades to a static layout
   when motion is reduced or JS/GSAP is unavailable.
   ========================================================= */
(function () {
  'use strict';

  var root = document.documentElement;
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  /* ---------- Always-on interface bits (work without GSAP) ---------- */

  // Mobile drawer
  var burger = document.getElementById('burger');
  var drawer = document.getElementById('drawer');
  var drawerClose = document.getElementById('drawerClose');
  function setDrawer(open) {
    if (!drawer) return;
    drawer.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (burger) burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.style.overflow = open ? 'hidden' : '';
  }
  if (burger) burger.addEventListener('click', function () { setDrawer(!drawer.classList.contains('is-open')); });
  if (drawerClose) drawerClose.addEventListener('click', function () { setDrawer(false); });
  if (drawer) drawer.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setDrawer(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setDrawer(false); });

  // Year-agnostic footer note hook (left intentionally simple)

  /* ---------- Bail out to the static layout ---------- */
  if (REDUCED || !hasGSAP) {
    root.classList.add('rm');
    var entryEl = document.getElementById('entry');
    if (entryEl) entryEl.classList.add('is-done');
    // Headers still need their solid state on scroll.
    var hdr = document.querySelector('.header');
    if (hdr) {
      window.addEventListener('scroll', function () {
        hdr.classList.toggle('is-solid', window.scrollY > window.innerHeight * 0.7);
      }, { passive: true });
    }
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- Lenis ---------- */
  var lenis = null;
  if (typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ duration: 1.05, smoothWheel: true, touchMultiplier: 1.6 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  // Anchor links go through Lenis so pinned sections resolve correctly
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (!id || id === '#') return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { offset: -70 });
      else target.scrollIntoView({ behavior: 'smooth' });
    });
  });

  /* ---------- Text splitting ---------- */
  function splitLines(el) {
    if (el.dataset.splitDone) return Array.prototype.slice.call(el.querySelectorAll('.line-inner'));
    var ft = el.querySelectorAll('.ft-line');
    if (ft.length) {
      ft.forEach(function (s) { s.innerHTML = '<span class="line"><span class="line-inner">' + s.innerHTML + '</span></span>'; });
    } else {
      var parts = el.innerHTML.split(/<br\s*\/?>/i);
      el.innerHTML = parts.map(function (p) {
        return '<span class="line"><span class="line-inner">' + p + '</span></span>';
      }).join('');
    }
    el.dataset.splitDone = '1';
    return Array.prototype.slice.call(el.querySelectorAll('.line-inner'));
  }

  function splitWords(el) {
    if (el.dataset.wordsDone) return Array.prototype.slice.call(el.querySelectorAll('.word'));
    el.innerHTML = el.textContent.trim().split(/\s+/).map(function (w) {
      return '<span class="word">' + w + '</span>';
    }).join(' ');
    el.dataset.wordsDone = '1';
    return Array.prototype.slice.call(el.querySelectorAll('.word'));
  }

  /* ---------- Entry veil ---------- */
  var entry = document.getElementById('entry');
  function playEntry(done) {
    if (!entry) { done(); return; }
    var word = document.getElementById('entryWord');
    var w = window.innerWidth, h = window.innerHeight;
    var size = Math.min(w * 0.135, h * 0.3);
    word.setAttribute('x', w / 2);
    word.setAttribute('y', h / 2);
    word.setAttribute('font-size', size);
    gsap.set(word, { svgOrigin: (w / 2) + ' ' + (h / 2) });

    if (lenis) lenis.stop();
    document.body.style.overflow = 'hidden';

    gsap.timeline({
      onComplete: function () {
        entry.classList.add('is-done');
        document.body.style.overflow = '';
        if (lenis) lenis.start();
        done();
      }
    })
      .to(word, { attr: { 'fill-opacity': 1 }, duration: 0.7, ease: 'power2.out' }, 0.15)
      .to('.entry__meta', { opacity: 0, duration: 0.5, ease: 'power2.in' }, 0.9)
      .to(word, { scale: 34, duration: 1.25, ease: 'power3.in' }, 1.05)
      .to(entry, { opacity: 0, duration: 0.35, ease: 'power2.out' }, 2.05);
  }

  /* ---------- Header ---------- */
  (function header() {
    var hdr = document.querySelector('.header');
    if (!hdr) return;
    var last = 0;
    ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: function (self) {
        var y = self.scroll();
        hdr.classList.toggle('is-solid', y > window.innerHeight * 0.7);
        hdr.classList.toggle('is-hidden', y > window.innerHeight && y > last && y - last > 4);
        last = y;
      }
    });
  })();

  /* ---------- Mobile dock ---------- */
  (function dock() {
    var el = document.getElementById('dock');
    if (!el) return;
    ScrollTrigger.create({
      trigger: '.hero', start: 'bottom top',
      endTrigger: '.footer', end: 'top bottom',
      onToggle: function (self) { el.classList.toggle('is-on', self.isActive); }
    });
  })();

  /* ---------- Generic reveals ---------- */
  function genericReveals() {
    document.querySelectorAll('[data-split]').forEach(function (el) {
      var lines = splitLines(el);
      gsap.set(lines, { yPercent: 110 });
      ScrollTrigger.create({
        trigger: el, start: 'top 88%', once: true,
        onEnter: function () {
          gsap.to(lines, { yPercent: 0, duration: 1.1, ease: 'power3.out', stagger: 0.09 });
        }
      });
    });

    document.querySelectorAll('[data-fade]').forEach(function (el) {
      gsap.set(el, { y: 26, opacity: 0 });
      ScrollTrigger.create({
        trigger: el, start: 'top 90%', once: true,
        onEnter: function () { gsap.to(el, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out' }); }
      });
    });
  }

  /* ---------- Hero ---------- */
  function hero() {
    var media = document.querySelector('[data-hero-media]');
    if (media) {
      gsap.to(media, {
        yPercent: 16, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    }
    var badge = document.querySelector('.hero__badge');
    if (badge) {
      gsap.from(badge, { opacity: 0, scale: 0.86, rotate: -8, duration: 1.1, ease: 'power3.out', delay: 0.5 });
    }
  }

  /* ---------- Ribbon marquee ---------- */
  function ribbon() {
    var track = document.querySelector('[data-ribbon]');
    if (!track) return;
    var half = track.scrollWidth / 2;
    gsap.to(track, { x: -half, duration: 26, ease: 'none', repeat: -1 });
  }

  /* ---------- Moments: the pinned century sequence ---------- */
  function moments() {
    var pin = document.querySelector('[data-moments]');
    if (!pin || window.innerWidth <= 860) return;

    var imgs = Array.prototype.slice.call(pin.querySelectorAll('[data-moment-img]'));
    var caps = Array.prototype.slice.call(pin.querySelectorAll('[data-moment-cap]'));
    var bar = pin.querySelector('[data-moment-bar]');
    var num = pin.querySelector('[data-moment-n]');
    var n = imgs.length;
    if (!n) return;

    var IN = { left: '68vw', top: '76vh', width: '9vw', height: '11vw', opacity: 0 };
    var MID = { left: '33vw', top: '11vh', width: '41vw', height: '64vh', opacity: 1 };
    var OUT = { left: '5vw', top: '80vh', width: '7vw', height: '9vw', opacity: 0 };

    gsap.set(imgs, IN);
    gsap.set(caps, { opacity: 0, y: 28, left: '77vw', top: '20vh' });

    var tl = gsap.timeline({
      scrollTrigger: {
        trigger: pin, start: 'top top', end: '+=' + (n * 110) + '%',
        pin: true, scrub: 0.6, anticipatePin: 1,
        invalidateOnRefresh: true
      }
    });

    imgs.forEach(function (img, i) {
      var cap = caps[i];
      var at = i * 1;
      tl.to(img, { left: MID.left, top: MID.top, width: MID.width, height: MID.height, opacity: 1, duration: 0.55, ease: 'power2.out' }, at)
        .to(cap, { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }, at + 0.12);

      if (i < n - 1) {
        tl.to(cap, { opacity: 0, y: -24, duration: 0.3, ease: 'power2.in' }, at + 0.68)
          .to(img, { left: OUT.left, top: OUT.top, width: OUT.width, height: OUT.height, opacity: 0, duration: 0.45, ease: 'power2.in' }, at + 0.62);
      }
    });

    ScrollTrigger.create({
      trigger: pin, start: 'top top', end: '+=' + (n * 110) + '%', scrub: true,
      onUpdate: function (self) {
        if (bar) bar.style.transform = 'scaleX(' + Math.max(0.06, self.progress).toFixed(3) + ')';
        if (num) {
          var i = Math.min(n, Math.floor(self.progress * n) + 1);
          num.textContent = String(i).padStart(2, '0');
        }
      }
    });
  }

  /* ---------- Float: drifting vignettes ---------- */
  function floatObjs() {
    var pin = document.querySelector('[data-float]');
    if (!pin || window.innerWidth <= 860) return;

    pin.querySelectorAll('[data-obj]').forEach(function (el, i) {
      var f = parseFloat(el.dataset.obj) || 1;
      gsap.set(el, { rotate: (i % 2 ? 1 : -1) * (2 + i * 0.6) });
      gsap.fromTo(el,
        { yPercent: 40 * f, xPercent: (i % 2 ? 6 : -6) },
        {
          yPercent: -50 * f, xPercent: 0, ease: 'none',
          scrollTrigger: { trigger: pin, start: 'top bottom', end: 'bottom top', scrub: 0.5 }
        });
    });
  }

  /* ---------- Programme: horizontal pinned scroll ---------- */
  function programme() {
    var pin = document.querySelector('[data-prog]');
    var track = document.querySelector('[data-prog-track]');
    var bar = document.querySelector('[data-prog-bar]');
    if (!pin || !track || window.innerWidth <= 860) return;

    var distance = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };

    var tween = gsap.to(track, {
      x: function () { return -distance(); },
      ease: 'none',
      scrollTrigger: {
        trigger: pin, start: 'top top',
        end: function () { return '+=' + (distance() + window.innerHeight * 0.4); },
        pin: true, scrub: 0.5, anticipatePin: 1, invalidateOnRefresh: true,
        onUpdate: function (self) { if (bar) gsap.set(bar, { scaleX: self.progress }); }
      }
    });
    return tween;
  }

  /* ---------- Spotlight: clip-path opening ---------- */
  function spotlight() {
    var sec = document.querySelector('.spotlight');
    if (!sec) return;
    var media = sec.querySelector('[data-spot-media]');
    var shade = sec.querySelector('[data-spot-shade]');
    var content = sec.querySelector('[data-spot-content]');
    var label = sec.querySelector('[data-spot-label]');

    var tl = gsap.timeline({
      scrollTrigger: { trigger: sec, start: 'top top', end: '+=160%', pin: true, scrub: 0.5, anticipatePin: 1 }
    });

    tl.fromTo(media,
      { clipPath: 'inset(18% 32% 28% 32%)', webkitClipPath: 'inset(18% 32% 28% 32%)' },
      { clipPath: 'inset(0% 0% 0% 0%)', webkitClipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power2.inOut' }, 0)
      .to(media.querySelector('img'), { scale: 1, duration: 1.2, ease: 'none' }, 0)
      .to(label, { opacity: 0, y: 30, duration: 0.4, ease: 'power2.in' }, 0.1)
      .to(shade, { opacity: 1, duration: 0.5, ease: 'power2.out' }, 0.55)
      .fromTo(content, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' }, 0.65);
  }

  /* ---------- Tunnel: 3D walk-through ---------- */
  function tunnel() {
    var pin = document.querySelector('[data-tunnel]');
    var stage = document.querySelector('[data-tunnel-stage]');
    if (!pin || !stage || window.innerWidth <= 860) return;

    var title = stage.querySelector('[data-tunnel-title]');
    var plates = Array.prototype.slice.call(stage.querySelectorAll('[data-plate]'));
    var hud = pin.querySelector('[data-tunnel-hud]');
    var capEl = pin.querySelector('[data-tunnel-cap]');
    var subEl = pin.querySelector('[data-tunnel-sub]');
    var nEl = pin.querySelector('[data-tunnel-n]');
    var barEl = pin.querySelector('[data-tunnel-bar]');
    if (!plates.length) return;

    var SP = 720;                  // z spacing between frames
    var NEAR = 330;                // past the camera
    var FAR = -SP * 1.9;           // appearing out of the dark
    var layers = [title].concat(plates);
    var current = -1;

    function place(progress) {
      var camera = progress * (plates.length + 0.8) * SP;

      layers.forEach(function (layer, i) {
        var baseZ = -i * SP;
        var ez = baseZ + camera;
        var x = 0, ry = 0, y = 0;

        if (i > 0) {
          var side = (i % 2 === 0) ? 1 : -1;
          x = side * window.innerWidth * 0.33;
          ry = -side * 26;
          y = (i % 3 === 0) ? -window.innerHeight * 0.06 : window.innerHeight * 0.04;
        }

        var o = 0;
        if (ez < NEAR && ez > FAR) {
          o = 1;
          if (ez > 40) o = 1 - (ez - 40) / (NEAR - 40);
          else if (ez < FAR * 0.55) o = (ez - FAR) / (FAR * 0.55 - FAR);
        }

        layer.style.opacity = Math.max(0, Math.min(1, o)).toFixed(3);
        layer.style.transform =
          'translate(-50%, -50%) translate3d(' + x + 'px,' + y + 'px,' + ez + 'px) rotateY(' + ry + 'deg)';
      });

      // HUD follows whichever plate is nearest in front of the camera
      var best = -1, bestD = Infinity;
      plates.forEach(function (p, i) {
        var ez = -(i + 1) * SP + camera;
        var d = Math.abs(ez + 120);
        if (d < bestD) { bestD = d; best = i; }
      });

      if (hud) hud.style.opacity = progress > 0.06 && progress < 0.97 ? '1' : '0';
      if (best !== current && best >= 0) {
        current = best;
        var p = plates[best];
        if (capEl) capEl.textContent = p.dataset.cap || '';
        if (subEl) subEl.textContent = p.dataset.sub || '';
        if (nEl) nEl.textContent = String(best + 1).padStart(2, '0');
      }
      if (barEl) barEl.style.transform = 'scaleX(' + progress.toFixed(3) + ')';
    }

    place(0);

    ScrollTrigger.create({
      trigger: pin, start: 'top top', end: '+=' + ((plates.length + 1) * 85) + '%',
      pin: true, scrub: 0.5, anticipatePin: 1, invalidateOnRefresh: true,
      onUpdate: function (self) { place(self.progress); },
      onRefresh: function (self) { place(self.progress); }
    });
  }

  /* ---------- Quote: word by word ---------- */
  function quote() {
    var p = document.querySelector('[data-words]');
    if (!p) return;
    var words = splitWords(p);
    gsap.to(words, {
      opacity: 1, ease: 'none', stagger: 1,
      scrollTrigger: { trigger: p, start: 'top 80%', end: 'bottom 55%', scrub: 0.6 }
    });
  }

  /* ---------- Deck: the estate carousel ---------- */
  function deck() {
    var pin = document.querySelector('[data-deck]');
    var stage = document.querySelector('[data-deck-stage]');
    if (!pin || !stage || window.innerWidth <= 860) return;

    var cards = Array.prototype.slice.call(stage.querySelectorAll('.swatch'));
    var n = cards.length;
    if (!n) return;

    var step = 360 / n;

    function radius() {
      var cw = cards[0].getBoundingClientRect().width || 220;
      return (cw / 2) / Math.tan(Math.PI / n) * 1.25;
    }

    function place(progress) {
      var R = radius();
      cards.forEach(function (card, i) {
        var rot = i * step - progress * 360;
        var rad = rot * Math.PI / 180;
        var depth = Math.cos(rad);                 // 1 = front, -1 = back
        card.style.transform = 'rotateY(' + rot + 'deg) translateZ(' + R + 'px)';
        card.style.opacity = depth > 0.02 ? (0.4 + 0.6 * depth).toFixed(3) : '0';
        card.style.zIndex = String(Math.round(depth * 100) + 200);
      });
    }

    gsap.set(stage, { rotateX: -5 });
    place(0);

    ScrollTrigger.create({
      trigger: pin, start: 'top top', end: '+=' + (n * 70) + '%',
      pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true,
      onUpdate: function (self) { place(self.progress); },
      onRefresh: function (self) { place(self.progress); }
    });
  }

  /* ---------- Boot ---------- */
  function build() {
    genericReveals();
    hero();
    ribbon();
    moments();
    floatObjs();
    programme();
    spotlight();
    tunnel();
    quote();
    deck();
    ScrollTrigger.refresh();
  }

  function start() {
    playEntry(function () { /* entry finished */ });
    build();
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(start).catch(start);
  } else {
    window.addEventListener('load', start);
  }

  // Rebuild pinned geometry on significant resize (orientation / width changes)
  var lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    if (Math.abs(window.innerWidth - lastW) < 40) { ScrollTrigger.refresh(); return; }
    lastW = window.innerWidth;
    ScrollTrigger.refresh();
  });
})();
