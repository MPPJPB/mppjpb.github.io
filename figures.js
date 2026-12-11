/* Figures and motion for the site. The numbers come from data.js. */
(function () {
  'use strict';
  var D = window.SITE_DATA;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';

  function svg(name, attrs, parent, text) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function whenVisible(node, fn, threshold) {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { io.disconnect(); fn(); }
    }, { threshold: threshold || 0.35 });
    io.observe(node);
  }
  function superscript(n) {
    var map = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
                '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
    return String(n).split('').map(function (c) { return map[c]; }).join('');
  }

  /* ---------- 1. Scroll reveal, section highlight, top-bar shadow ---------- */
  function initMotion() {
    var bar = document.querySelector('.topbar');
    function onScroll() { bar.classList.toggle('scrolled', window.scrollY > 8); }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* gentle parallax: distant ridges sink a little while scrolling */
    var ridges = document.querySelectorAll('.range path');
    if (!reduceMotion && ridges.length) {
      var rates = [0.14, 0.1, 0.065, 0.03, 0];
      window.addEventListener('scroll', function () {
        var y = Math.min(window.scrollY, 900);
        ridges.forEach(function (r, i) { r.style.transform = 'translateY(' + (y * rates[i]).toFixed(1) + 'px)'; });
      }, { passive: true });
    }

    if (!('IntersectionObserver' in window)) return;

    var links = {};
    document.querySelectorAll('.topbar nav a').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        for (var id in links) links[id].removeAttribute('aria-current');
        if (links[en.target.id]) links[en.target.id].setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    document.querySelectorAll('main section[id]').forEach(function (s) { spy.observe(s); });

    var targets = document.querySelectorAll(
      '.intro, .lede, .tags, section[id] > h2, .project > h3, .project > .meta, .project > p, ' +
      '.project > mjx-container, .fig, .entries li, address');
    if (reduceMotion) {
      document.querySelectorAll('.diagrams').forEach(function (d) { d.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    targets.forEach(function (t) { t.classList.add('reveal'); io.observe(t); });
  }

  /* ---------- 2. Pade bounds on zeta(2) ---------- */
  function initPade() {
    var fig = document.getElementById('fig-pade');
    if (!fig || !D) return;
    var rows = D.pade.rows, truth = D.pade.true, NMAX = rows.length;
    var slider = fig.querySelector('input[type=range]');
    var status = fig.querySelector('.fig-status');
    var button = fig.querySelector('button');
    var cells = { upper: fig.querySelector('[data-row=upper]'), truth: fig.querySelector('[data-row=truth]'),
                  lower: fig.querySelector('[data-row=lower]') };
    slider.max = NMAX;

    var plot = fig.querySelector('svg');
    var W = 640, H = 250, L = 58, R = 14, T = 12, B = 38;
    var yTop = -1, yBot = -23;
    function X(n) { return L + (n - 1) / (NMAX - 1) * (W - L - R); }
    function Y(e) { return T + (yTop - e) / (yTop - yBot) * (H - T - B); }
    for (var e = -1; e >= -21; e -= 4) {
      svg('line', { x1: L, x2: W - R, y1: Y(e), y2: Y(e), class: 'grid' }, plot);
      svg('text', { x: L - 8, y: Y(e) + 4, 'text-anchor': 'end', class: 'tick' }, plot, '10' + superscript(e));
    }
    for (var n = 2; n <= NMAX; n += 2) {
      svg('text', { x: X(n), y: H - B + 18, 'text-anchor': 'middle', class: 'tick' }, plot, String(n));
    }
    svg('text', { x: (L + W - R) / 2, y: H - 3, 'text-anchor': 'middle', class: 'tick axis' }, plot, 'N');
    svg('text', { x: L + 6, y: H - B - 8, class: 'tick axis' }, plot, 'distance to ζ(2)');

    var series = [
      { key: 'eTaylor', cls: 's-taylor' },
      { key: 'eLower', cls: 's-lower' },
      { key: 'eUpper', cls: 's-upper' }
    ];
    series.forEach(function (s) {
      s.line = svg('polyline', { class: 'series ' + s.cls, fill: 'none' }, plot);
      s.dots = rows.map(function (r) {
        return svg('circle', { cx: X(r.N), cy: Y(r[s.key]), r: 3.2, class: 'dot ' + s.cls }, plot);
      });
    });
    var cursor = svg('line', { y1: T, y2: H - B, class: 'cursor' }, plot);

    function digits(cell, str, common) {
      cell.textContent = '';
      var a = document.createElement('span'); a.className = 'fixed'; a.textContent = str.slice(0, common);
      var b = document.createElement('span'); b.className = 'loose'; b.textContent = str.slice(common);
      cell.appendChild(a); cell.appendChild(b);
    }
    function show(N) {
      var r = rows[N - 1];
      slider.value = N;
      digits(cells.upper, r.upper, r.common);
      digits(cells.truth, truth, r.common);
      digits(cells.lower, r.lower, r.common);
      var fixed = Math.max(r.common - 1, 0);
      status.textContent = 'N = ' + N + ' · ' + (2 * N + 1) + ' series coefficients · ' +
        fixed + (fixed === 1 ? ' digit' : ' digits') + ' fixed';
      series.forEach(function (s) {
        s.line.setAttribute('points', rows.slice(0, N).map(function (q) { return X(q.N) + ',' + Y(q[s.key]); }).join(' '));
        s.dots.forEach(function (d, i) { d.classList.toggle('on', i < N); });
      });
      cursor.setAttribute('x1', X(N)); cursor.setAttribute('x2', X(N));
    }

    var timer = null;
    function stop() { if (timer) { clearInterval(timer); timer = null; } button.textContent = 'Replay'; }
    function play() {
      stop();
      var N = 1; show(N);
      button.textContent = 'Pause';
      timer = setInterval(function () {
        N += 1; show(N);
        if (N >= NMAX) stop();
      }, 650);
    }
    button.addEventListener('click', function () { if (timer) stop(); else play(); });
    slider.addEventListener('input', function () { stop(); show(+slider.value); });

    if (reduceMotion) { show(NMAX); }
    else { show(1); whenVisible(fig, play, 0.5); }
  }

  /* ---------- 3. zeta(1/2 + it) in the complex plane ---------- */
  function initZeta() {
    var fig = document.getElementById('fig-zeta');
    if (!fig || !D) return;
    var Z = D.zeta, pts = Z.trace, zeros = Z.zeros;
    var plot = fig.querySelector('svg');
    var status = fig.querySelector('.fig-status');
    var button = fig.querySelector('button');
    var W = 640, PH = 300, TL = 352;               /* plot height, timeline y */
    var xmin = -2, xmax = 4.2, ymin = -2.7, ymax = 2.6;
    var sc = Math.min(W / (xmax - xmin), PH / (ymax - ymin));
    var ox = (W - sc * (xmax - xmin)) / 2;
    function PX(re) { return ox + (re - xmin) * sc; }
    function PY(im) { return (ymax - im) * sc; }

    svg('line', { x1: PX(xmin), x2: PX(xmax), y1: PY(0), y2: PY(0), class: 'grid' }, plot);
    svg('line', { x1: PX(0), x2: PX(0), y1: PY(ymax), y2: PY(ymin), class: 'grid' }, plot);
    for (var k = -1; k <= 3; k++) {
      if (k === 0) continue;
      svg('line', { x1: PX(k), x2: PX(k), y1: PY(0) - 3, y2: PY(0) + 3, class: 'grid strong' }, plot);
      svg('text', { x: PX(k), y: PY(0) + 16, 'text-anchor': 'middle', class: 'tick' }, plot, String(k).replace('-', '−'));
    }
    svg('text', { x: PX(xmax) - 2, y: PY(0) - 7, 'text-anchor': 'end', class: 'tick axis' }, plot, 'Re ζ');
    svg('text', { x: PX(0) + 7, y: PY(ymax) + 12, class: 'tick axis' }, plot, 'Im ζ');
    var pulses = svg('g', {}, plot);
    var path = svg('polyline', { class: 'series s-upper trace', fill: 'none' }, plot);
    svg('circle', { cx: PX(0), cy: PY(0), r: 4, class: 'origin' }, plot);
    var head = svg('circle', { r: 4, class: 'head' }, plot);

    /* timeline */
    var tl0 = 40, tl1 = W - 20;
    function TX(t) { return tl0 + t / Z.tmax * (tl1 - tl0); }
    svg('line', { x1: tl0, x2: tl1, y1: TL, y2: TL, class: 'grid strong' }, plot);
    var progress = svg('line', { x1: tl0, x2: tl0, y1: TL, y2: TL, class: 'progress' }, plot);
    for (var t = 0; t <= Z.tmax; t += 10) {
      svg('line', { x1: TX(t), x2: TX(t), y1: TL, y2: TL + 5, class: 'grid strong' }, plot);
      svg('text', { x: TX(t), y: TL + 19, 'text-anchor': 'middle', class: 'tick' }, plot, String(t));
    }
    svg('text', { x: tl0 - 12, y: TL + 4, 'text-anchor': 'end', class: 'tick axis' }, plot, 't');
    var marks = zeros.map(function (g) {
      return svg('circle', { cx: TX(g), cy: TL, r: 4, class: 'zero' }, plot);
    });

    var coords = pts.map(function (p) { return PX(p[0]).toFixed(1) + ',' + PY(p[1]).toFixed(1); });
    var passed = 0;
    function draw(t, animate) {
      var f = Math.min(t / Z.step, pts.length - 1), i = Math.floor(f), w = f - i;
      var a = pts[i], b = pts[Math.min(i + 1, pts.length - 1)];
      var hx = PX(a[0] + (b[0] - a[0]) * w), hy = PY(a[1] + (b[1] - a[1]) * w);
      path.setAttribute('points', coords.slice(0, i + 1).join(' ') + ' ' + hx.toFixed(1) + ',' + hy.toFixed(1));
      head.setAttribute('cx', hx); head.setAttribute('cy', hy);
      progress.setAttribute('x2', TX(t));
      var count = 0;
      zeros.forEach(function (g, j) { var on = g <= t; marks[j].classList.toggle('on', on); if (on) count++; });
      if (animate && count > passed) {
        var ring = svg('circle', { cx: PX(0), cy: PY(0), r: 4, class: 'pulse' }, pulses);
        ring.addEventListener('animationend', function () { ring.remove(); });
      }
      passed = count;
      status.textContent = 't = ' + t.toFixed(1) + ' · ' + count + (count === 1 ? ' zero' : ' zeros') + ' passed';
    }

    var DURATION = 20000, raf = null;
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } button.textContent = 'Replay'; }
    function play() {
      stop(); passed = 0;
      button.textContent = 'Pause';
      var t0 = null;
      function frame(now) {
        if (t0 === null) t0 = now;
        var t = Math.min((now - t0) / DURATION, 1) * Z.tmax;
        draw(t, true);
        if (t < Z.tmax) raf = requestAnimationFrame(frame); else stop();
      }
      raf = requestAnimationFrame(frame);
    }
    button.addEventListener('click', function () { if (raf) stop(); else play(); });

    if (reduceMotion) { draw(Z.tmax, false); }
    else { draw(0, false); whenVisible(fig, play, 0.5); }
  }

  function start() { initPade(); initZeta(); initMotion(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
