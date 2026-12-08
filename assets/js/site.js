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
      if (el.dataset.revealed) return;          // already on screen: leave it alone
      var lines = splitLines(el);
      gsap.set(lines, { yPercent: 110 });
      ScrollTrigger.create({
        trigger: el, start: 'top 88%', once: true,
        onEnter: function () {
          el.dataset.revealed = '1';
          gsap.to(lines, { yPercent: 0, duration: 1.1, ease: 'power3.out', stagger: 0.09 });
        }
      });
    });

    document.querySelectorAll('[data-fade]').forEach(function (el) {
      if (el.dataset.revealed) return;
      gsap.set(el, { y: 26, opacity: 0 });
      ScrollTrigger.create({
        trigger: el, start: 'top 90%', once: true,
        onEnter: function () {
          el.dataset.revealed = '1';
          gsap.to(el, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out' });
        }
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
    if (!pin || window.innerWidth < 1100) return;

    var cards = Array.prototype.slice.call(pin.querySelectorAll('[data-mcard]'));
    var bg = pin.querySelector('[data-moment-bg]');
    var bar = pin.querySelector('[data-moment-bar]');
    var num = pin.querySelector('[data-moment-n]');
    var n = cards.length;
    if (!n) return;

    // Settled tilt per card, alternating, so the finished pile looks hand-stacked
    // rather than machine-aligned. Entry tilt is larger and in the same direction.
    var REST = [-1.7, 1.3, -1.1, 1.8, -0.9];
    function rest(i) { return REST[i % REST.length]; }

    cards.forEach(function (c, i) {
      c.style.zIndex = String(i + 1);
      if (i === 0) {
        gsap.set(c, { yPercent: 0, rotate: rest(0), scale: 1 });
      } else {
        // Off the bottom of the stage, tipped, ready to be dealt onto the pile.
        gsap.set(c, { yPercent: 122, rotate: rest(i) * 4.2, scale: 1.015 });
      }
    });

    var tl = gsap.timeline({
      scrollTrigger: {
        trigger: pin, start: 'top top', end: '+=' + (n * 92) + '%',
        pin: true, scrub: 0.65, anticipatePin: 1, invalidateOnRefresh: true
      }
    });

    // The backdrop reads the era off the card that is currently on top.
    var years = cards.map(function (c) {
      var y = c.querySelector('.mcard__year');
      return y ? y.textContent.trim() : '';
    });
    if (bg) bg.textContent = years[0];

    for (var i = 1; i < n; i++) {
      var at = i - 1;
      // The card already on top sinks back a touch, so the incoming one reads as landing on it.
      tl.to(cards[i - 1], {
        yPercent: -3.2, scale: 0.955, rotate: rest(i - 1) * 0.45,
        duration: 0.85, ease: 'power2.inOut'
      }, at);
      tl.to(cards[i], {
        yPercent: 0, rotate: rest(i), scale: 1,
        duration: 0.85, ease: 'power3.out'
      }, at);

      // Swap the backdrop era under cover of its own fade, both scrub directions.
      if (bg) {
        (function (prev, next) {
          tl.to(bg, { opacity: 0, duration: 0.3, ease: 'power1.in' }, at + 0.1)
            .add(function () { bg.textContent = tl.scrollTrigger && tl.scrollTrigger.direction < 0 ? prev : next; })
            .to(bg, { opacity: 1, duration: 0.4, ease: 'power1.out' });
        })(years[i - 1], years[i]);
      }
    }

    // A slow drift the whole way, so the backdrop never feels pinned in place.
    if (bg) tl.to(bg, { yPercent: -8, ease: 'none', duration: Math.max(1, n - 1) }, 0);

    ScrollTrigger.create({
      trigger: pin, start: 'top top', end: '+=' + (n * 92) + '%', scrub: true,
      onUpdate: function (self) {
        if (bar) bar.style.transform = 'scaleX(' + Math.max(0.06, self.progress).toFixed(3) + ')';
        if (num) {
          var i = Math.min(n, Math.floor(self.progress * n) + 1);
          num.textContent = String(i).padStart(2, '0');
        }
      }
    });
  }

  /* ---------- Event filters (What's On) ---------- */
  function filters() {
    var bar = document.querySelector('[data-filters]');
    var grid = document.querySelector('[data-event-grid]');
    if (!bar || !grid) return;

    var buttons = Array.prototype.slice.call(bar.querySelectorAll('[data-filter]'));
    var cards = Array.prototype.slice.call(grid.querySelectorAll('[data-cat]'));
    var count = bar.querySelector('[data-filter-count]');
    var empty = document.querySelector('[data-filter-empty]');

    function apply(key) {
      var shown = 0;
      cards.forEach(function (card) {
        var match = key === 'all' || (' ' + card.dataset.cat + ' ').indexOf(' ' + key + ' ') > -1;
        card.hidden = !match;
        if (match) shown++;
      });

      buttons.forEach(function (b) {
        var on = b.dataset.filter === key;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });

      if (count) count.textContent = shown + (shown === 1 ? ' event' : ' events');
      if (empty) empty.hidden = shown > 0;

      // Hiding cards changes the page height, so anything pinned below needs
      // its start and end positions recalculated.
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    }

    buttons.forEach(function (b) {
      b.addEventListener('click', function () { apply(b.dataset.filter); });
    });

    apply('all');
  }

  /* ---------- Float: drifting vignettes ---------- */
  function floatObjs() {
    var pin = document.querySelector('[data-float]');
    if (!pin || window.innerWidth < 1100) return;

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
    if (!pin || !track || window.innerWidth < 1100) return;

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

  /* ---------- Gallery: pan along the wall ---------- */
  function wall() {
    var pin = document.querySelector('[data-wall]');
    var track = document.querySelector('[data-wall-track]');
    if (!pin || !track || window.innerWidth < 1100) return;

    var hung = Array.prototype.slice.call(track.querySelectorAll('[data-hung]'));
    var nEl = pin.querySelector('[data-wall-n]');
    var barEl = pin.querySelector('[data-wall-bar]');
    var lit = -1;
    if (!hung.length) return;

    var distance = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };

    // Light whichever picture is nearest the middle of the room
    function updateLit(progress) {
      var mid = window.innerWidth / 2;
      var best = -1, bestD = Infinity;
      for (var i = 0; i < hung.length; i++) {
        var r = hung[i].getBoundingClientRect();
        var d = Math.abs((r.left + r.width / 2) - mid);
        if (d < bestD) { bestD = d; best = i; }
      }
      // only light it once it is genuinely in the room, not merely the closest
      if (bestD > window.innerWidth * 0.42) best = -1;

      if (best !== lit) {
        if (lit > -1) hung[lit].classList.remove('is-lit');
        lit = best;
        if (lit > -1) {
          hung[lit].classList.add('is-lit');
          if (nEl) nEl.textContent = String(lit + 1).padStart(2, '0');
        }
      }
      if (barEl) barEl.style.transform = 'scaleX(' + progress.toFixed(3) + ')';
    }

    gsap.to(track, {
      x: function () { return -distance(); },
      ease: 'none',
      onUpdate: function () {
        var d = distance();
        var x = gsap.getProperty(track, 'x') || 0;
        updateLit(d ? Math.min(1, Math.max(0, -x / d)) : 0);
      },
      scrollTrigger: {
        trigger: pin, start: 'top top',
        end: function () { return '+=' + (distance() + window.innerHeight * 0.5); },
        pin: true, scrub: 0.5, anticipatePin: 1, invalidateOnRefresh: true,
        onRefresh: function () { updateLit(0); }
      }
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

  /* ---------- Deck: the estate, dealt out ---------- */
  function deck() {
    var pin = document.querySelector('[data-deck]');
    var stage = document.querySelector('[data-deck-stage]');
    if (!pin || !stage || window.innerWidth < 1100) return;

    var cards = Array.prototype.slice.call(stage.querySelectorAll('.swatch'));
    var n = cards.length;
    if (!n) return;

    var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };

    // Each card deals a little after the one before it, so they land in sequence.
    var LEAD = 0.055;                       // gap between one card starting and the next
    var SPAN = 1 - LEAD * (n - 1);          // how long a single card takes

    function geometry() {
      // offsetWidth, not getBoundingClientRect: the latter includes the live rotation,
      // which would inflate the step on every frame and push the outer cards off screen.
      var cw = cards[0].offsetWidth || 200;
      var gap = Math.min(window.innerWidth * 0.015, 22);
      var stepX = cw + gap;
      var spread = stepX * (n - 1) / 2;
      var limit = window.innerWidth / 2 - cw * 0.80;   // room for the tilt overhang
      return { stepX: stepX, spread: Math.max(0, Math.min(spread, limit)) };
    }

    function place(progress) {
      var g = geometry();
      for (var i = 0; i < n; i++) {
        var local = (progress - i * LEAD) / SPAN;
        local = easeOut(Math.max(0, Math.min(1, local)));

        // stacked start: a slightly untidy pile in the middle
        var fromRot = (i - (n - 1) / 2) * 1.6;
        var fromY = i * -1.5;

        // dealt end: a shallow arc, centre cards riding higher than the outer ones
        var t = (i - (n - 1) / 2) / ((n - 1) / 2);   // -1 .. 1
        var toX = t * g.spread;
        var toY = -26 + (t * t) * 54;
        var toRot = t * 8;

        var x = toX * local;
        var y = fromY + (toY - fromY) * local;
        var rot = fromRot + (toRot - fromRot) * local;
        var scale = 0.94 + 0.06 * local;

        cards[i].style.transform =
          'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + rot.toFixed(2) + 'deg) scale(' + scale.toFixed(3) + ')';
        cards[i].style.zIndex = String(100 + i);
      }
    }

    place(0);

    ScrollTrigger.create({
      trigger: pin, start: 'top top', end: '+=' + (n * 48) + '%',
      pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true,
      onUpdate: function (self) { place(self.progress); },
      onRefresh: function (self) { place(self.progress); }
    });
  }

  /* ---------- Boot ---------- */

  // Everything the pinned chapters write inline. Cleared before a rebuild so the
  // stacked stylesheet is not fighting leftover inline transforms.
  var PINNED_TARGETS = [
    '[data-mcard]', '[data-moment-bg]', '[data-moment-bar]', '[data-obj]',
    '[data-prog-track]', '[data-prog-bar]',
    '[data-spot-media]', '[data-spot-shade]', '[data-spot-content]', '[data-spot-label]',
    '[data-wall-track]', '[data-wall-bar]',
    '[data-deck-stage]', '.swatch'
  ].join(',');

  function build() {
    genericReveals();
    hero();
    ribbon();
    quote();
    moments();
    floatObjs();
    programme();
    spotlight();
    wall();
    deck();
    filters();
    ScrollTrigger.refresh();
  }

  function rebuild() {
    ScrollTrigger.getAll().forEach(function (st) { st.kill(true); });
    gsap.killTweensOf(PINNED_TARGETS);
    gsap.set(PINNED_TARGETS, { clearProps: 'all' });
    document.querySelectorAll('.hung.is-lit').forEach(function (el) { el.classList.remove('is-lit'); });
    build();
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

  // Crossing the layout breakpoint swaps pinned chapters for stacked ones, so the
  // pins must be torn down and rebuilt rather than merely remeasured. Everything
  // else is a refresh. Debounced because resize fires continuously on a drag.
  var wasNarrow = window.innerWidth < 1100;
  var lastW = window.innerWidth;
  var t = null;
  window.addEventListener('resize', function () {
    clearTimeout(t);
    t = setTimeout(function () {
      var narrow = window.innerWidth < 1100;
      if (narrow !== wasNarrow) {
        wasNarrow = narrow;
        lastW = window.innerWidth;
        rebuild();
        return;
      }
      if (Math.abs(window.innerWidth - lastW) >= 40) lastW = window.innerWidth;
      ScrollTrigger.refresh();
    }, 180);
  });
})();
