// Draws small signal sketches in red "chart ink".
// <svg data-sig="ecg|eda|resp|gait|eeg|hr"> gets a path matching that signal type.
(function () {
  function rand(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }

  var gen = {
    ecg: function (w, h, r, beats) {
      var p = [], mid = h * 0.62, step = w / beats, a = h * 0.5;
      for (var b = 0; b < beats; b++) {
        var x = b * step, j = (r() - 0.5) * step * 0.06;
        x += j;
        p.push([x, mid], [x + step * .12, mid - a * .08], [x + step * .2, mid], [x + step * .3, mid],
               [x + step * .34, mid + a * .12], [x + step * .39, mid - a * .95], [x + step * .44, mid + a * .3],
               [x + step * .48, mid], [x + step * .62, mid], [x + step * .74, mid - a * .2], [x + step * .86, mid]);
      }
      p.push([w, mid]);
      return p;
    },
    eda: function (w, h, r) {
      var p = [], base = h * .8;
      for (var x = 0; x <= w; x += 2) {
        var t = x / w, y = base - t * h * .25;
        [0.22, 0.48, 0.71].forEach(function (c) { if (t > c) y -= h * .32 * Math.exp(-(t - c) * 14) * Math.min(1, (t - c) * 40); });
        p.push([x, y + (r() - .5) * 1.2]);
      }
      return p;
    },
    resp: function (w, h, r) {
      var p = [];
      for (var x = 0; x <= w; x += 2) {
        var t = x / w, f = t < .5 ? 5 : 3.2;
        p.push([x, h / 2 + Math.sin(t * Math.PI * 2 * f) * h * (t < .5 ? .22 : .36)]);
      }
      return p;
    },
    gait: function (w, h, r) {
      var p = [], n = 5, s = w / n, base = h * .85;
      for (var x = 0; x <= w; x += 2) {
        var ph = (x % s) / s, y = base;
        if (ph < .62) { var q = ph / .62; y = base - h * .7 * (Math.sin(q * Math.PI) * .75 + Math.sin(q * Math.PI * 2) * .0 + (Math.exp(-Math.pow((q - .2) / .1, 2)) + Math.exp(-Math.pow((q - .8) / .1, 2))) * .3); }
        p.push([x, y]);
      }
      return p;
    },
    eeg: function (w, h, r) {
      var p = [];
      for (var x = 0; x <= w; x += 2) {
        var t = x / w;
        var y = Math.sin(t * 60) * .18 + Math.sin(t * 23 + 1) * .22 + Math.sin(t * 131) * .08 + (r() - .5) * .25;
        p.push([x, h / 2 + y * h * .55]);
      }
      return p;
    },
    hr: function (w, h, r) {
      var p = [];
      for (var x = 0; x <= w; x += 3) {
        var t = x / w;
        var y = .3 + Math.sin(t * 9) * .12 + Math.sin(t * 2.3) * .2 + (r() - .5) * .08;
        p.push([x, h * (1 - y) - h * .1]);
      }
      return p;
    }
  };

  function path(pts) {
    return pts.map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' ');
  }

  window.drawSigs = function (root) { (root || document).querySelectorAll('svg[data-sig]:not([data-done])').forEach(drawOne); };
  var count = 0;
  function drawOne(svg) { var i = count++; svg.setAttribute('data-done', '');
    var vb = svg.viewBox.baseVal, w = vb.width || 220, h = vb.height || 56;
    var kind = svg.getAttribute('data-sig');
    var beats = parseInt(svg.getAttribute('data-beats') || '3', 10);
    var pts = gen[kind](w, h, rand(7 + i * 31), beats);
    var el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    el.setAttribute('d', path(pts));
    if (svg.hasAttribute('data-draw')) { el.setAttribute('pathLength', '1'); el.setAttribute('class', 'draw'); }
    svg.appendChild(el);
  }
  window.drawSigs();
})();

/* ---------------- home: live multi-wearable monitor ---------------- */
(function () {
  var cans = document.querySelectorAll('.chan canvas'); if (!cans.length) return;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches, dpr = window.devicePixelRatio || 1;
  var hr = 72, br = 14, fps = 60, t = 0;
  function g(p, c, w, a) { return a * Math.exp(-Math.pow((p - c) / w, 2)); }
  var scr = 0;
  var ph = { c: 0, r: 0 }; // phase accumulators so rate changes stay smooth
  var gen = {
    ecg: function (t) { var p = ph.c % 1; return g(p,.18,.035,.12) - g(p,.36,.012,.12) + g(p,.40,.014,1) - g(p,.44,.014,.28) + g(p,.66,.06,.25); },
    resp: function (t) { return .5 + .45 * Math.sin(2 * Math.PI * ph.r); },
    eda: function (t) { var p = (t % 4.5) / 4.5, r = p < .08 ? p / .08 : Math.exp(-(p - .08) * 5); return .3 + .06 * Math.sin(t * .4) + .5 * r; },
    ppg: function (t) { var p = (ph.c + .85) % 1; return g(p,.22,.08,1) + g(p,.45,.07,.35) - .1; },
    gait: function (t) { var P = 1.1, p = (t % P) / P; return p < .62 ? g(p,.14,.08,.9) + g(p,.46,.09,.8) + .25 * Math.sin(p / .62 * Math.PI) : 0; },
    eeg: function (t) { return .5 + .22 * Math.sin(2 * Math.PI * 10 * t) + .12 * Math.sin(2 * Math.PI * 4.3 * t + 1) + (Math.random() - .5) * .3; }
  };
  var ch = Array.prototype.map.call(cans, function (cv) {
    var k = cv.dataset.sig, col = cv.dataset.color, ctx = cv.getContext('2d');
    var o = { cv: cv, ctx: ctx, k: k, col: col, buf: [] };
    o.size = function () { o.W = cv.clientWidth; o.H = cv.clientHeight; cv.width = o.W * dpr; cv.height = o.H * dpr; ctx.setTransform(dpr,0,0,dpr,0,0); };
    o.size(); return o;
  });
  window.addEventListener('resize', function () { ch.forEach(function (o) { o.size(); }); });
  var step = 2;
  function push() { t += 1 / fps; ph.c += hr / 60 / fps; ph.r += br / 60 / fps; ch.forEach(function (o) { o.buf.push(gen[o.k](t)); }); }
  var n0 = Math.ceil((ch[0].W || 300) / step) + 2; for (var i = 0; i < n0; i++) push();
  function draw() {
    if (!still) { push(); push(); }
    ch.forEach(function (o) {
      var n = Math.ceil(o.W / step) + 1; while (o.buf.length > n) o.buf.shift();
      var c = o.ctx, H = o.H; c.clearRect(0, 0, o.W, H);
      var lo = Math.min.apply(null, o.buf), hi = Math.max.apply(null, o.buf), rg = Math.max(hi - lo, .4);
      if (o.k === 'eda') { lo = .2; rg = .9; }
      c.strokeStyle = o.col; c.lineWidth = 1.8; c.lineJoin = 'round'; c.shadowColor = o.col; c.shadowBlur = 5;
      c.beginPath();
      for (var i = 0; i < o.buf.length; i++) { var y = H - 4 - (o.buf[i] - lo) / rg * (H - 8); i ? c.lineTo(i * step, y) : c.moveTo(0, y); }
      c.stroke(); c.shadowBlur = 0;
    });
    if (!still) requestAnimationFrame(draw);
  }
  draw();
  var v = function (id, x) { var e = document.getElementById(id); if (e) e.textContent = x; };
  setInterval(function () {
    hr = Math.round(66 + Math.random() * 12); br = Math.round(12 + Math.random() * 5);
    v('v-ecg', hr); v('v-ppg', hr); v('v-resp', br); v('v-eda', (2.6 + Math.random() * 1.4).toFixed(1));
    v('v-gait', Math.round(104 + Math.random() * 8)); v('v-eeg', (9.5 + Math.random()).toFixed(1));
  }, 2500);
})();

/* ---------------- projects: body map ---------------- */
(function () {
  var data = window.PROJECTS; if (!data) return;
  var out = document.getElementById('readout'), picker = document.getElementById('picker');
  var sensors = document.querySelectorAll('.sensor');
  function esc(s) { return s; } // content is authored in this file, not user input
  function sig(kind) { return '<svg viewBox="0 0 120 30" preserveAspectRatio="none" data-sig="' + kind + '" data-beats="3" aria-hidden="true"></svg>'; }
  function show(id, focus) {
    var p = data.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    sensors.forEach(function (s) { s.classList.toggle('on', s.dataset.id === id); s.setAttribute('aria-pressed', s.dataset.id === id); });
    picker.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.id === id); });
    out.innerHTML = '<div class="fadein"><div class="where">' + sig(p.sig) + '<span>' + p.where + '</span></div>' +
      '<h3>' + p.title + '</h3><p class="when2">' + p.when + '</p>' + p.body +
      (p.fig ? '<figure><img src="' + p.fig[0] + '" alt="' + p.fig[1] + '" loading="lazy"><figcaption>' + p.fig[1] + '</figcaption></figure>' : '') +
      '<p class="used">' + p.used + '</p>' + (p.link ? '<a class="go" href="' + p.link + '">Code and write-up on GitHub</a>' : '') + '</div>';
    window.drawSigs && window.drawSigs(out);
    if (history.replaceState) history.replaceState(null, '', '#' + id);
    if (focus && window.innerWidth < 860) out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  picker.innerHTML = data.map(function (p) { return '<button type="button" data-id="' + p.id + '" aria-pressed="false">' + p.short + '</button>'; }).join('');
  picker.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) show(b.dataset.id, true); });
  sensors.forEach(function (s) {
    s.addEventListener('click', function () { show(s.dataset.id, true); });
    s.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(s.dataset.id, true); } });
  });
  var start = location.hash.slice(1);
  show(data.some(function (p) { return p.id === start; }) ? start : data[0].id, false);
})();

/* ---------------- experience: the recording ---------------- */
(function () {
  var D = window.STEPS; if (!D) return;
  var host = document.getElementById('rec'), det = document.getElementById('detail');
  var C = { Study: '#6b8afd', Research: '#ff4d5a', Work: '#e0a43a', Teaching: '#3fbf9f', Milestone: '#f4f1f1' };
  var lanes = ['Study', 'Research', 'Work', 'Teaching'];
  var t0 = [2019, 6], pxm = window.innerWidth < 700 ? 24 : 30, left = 24, NOW = [2026, 12];
  function m(ym) { var a = ym.split('-').map(Number); return (a[0] - t0[0]) * 12 + (a[1] - t0[1]); }
  function X(ym) { return left + m(ym) * pxm; }
  var end = '2027-04', W = X(end) + 30, H = 430, nowX = X(NOW[0] + '-' + NOW[1]);
  var laneY = { Study: 250, Research: 300, Work: 350, Teaching: 400 };
  var svg = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="group" aria-label="Career timeline from 2019 to now">';
  for (var y = 2020; y <= 2027; y++) { var x = X(y + '-01'); svg += '<line class="tick" x1="' + x + '" x2="' + x + '" y1="26" y2="' + (H - 8) + '"/><text class="yr" x="' + (x + 6) + '" y="20">' + y + '</text>'; }
  // activity -> heart rate
  function active(mo) { return D.filter(function (d) { return d.lane !== 'Milestone' && m(d.start) <= mo && m(d.end || d.start) > mo; }).length; }
  var p = 'M' + left + ' 120', x0 = left;
  while (x0 < nowX - 4) {
    var a = active((x0 - left) / pxm), hr = 52 + a * 22, sp = 4800 / hr, amp = 22 + a * 13, b = 120;
    var pts = [[.1, 0], [.2, -amp * .12], [.28, 0], [.36, 0], [.39, amp * .15], [.43, -amp], [.47, amp * .35], [.5, 0], [.66, 0], [.76, -amp * .25], [.86, 0], [1, 0]];
    pts.forEach(function (q) { var xx = x0 + q[0] * sp; if (xx < nowX) p += ' L' + xx.toFixed(1) + ' ' + (b + q[1]).toFixed(1); });
    x0 += sp;
  }
  p += ' L' + nowX + ' 120';
  svg += '<path class="trace" d="' + p + '"/>';
  svg += '<line x1="' + nowX + '" x2="' + (W - 10) + '" y1="120" y2="120" stroke="#3a3f4d" stroke-dasharray="4 6"/>';
  svg += '<g class="now"><circle class="ring" cx="' + nowX + '" cy="120" r="7"/><circle cx="' + nowX + '" cy="120" r="5"/></g><text class="yr" x="' + (nowX + 12) + '" y="106" style="fill:#ff4d5a">Now</text>';
  svg += '<line x1="' + nowX + '" x2="' + nowX + '" y1="128" y2="' + (H - 8) + '" stroke="#ff4d5a" stroke-opacity=".35" stroke-dasharray="3 4"/>';
  // lanes
  lanes.forEach(function (l) { svg += '<text class="lane-l" x="' + (X('2021-06')) + '" y="' + (laneY[l] + 20) + '">' + l + '</text>'; });
  var mi = 0;
  D.forEach(function (d) {
    var on = 'tabindex="0" role="button" aria-label="' + d.title + ', ' + d.when + '" data-id="' + d.id + '"';
    if (d.lane === 'Milestone') {
      var mx = X(d.start), ly = 170 + (mi++ % 2) * 18;
      svg += '<g class="step mark" ' + on + '><circle cx="' + mx + '" cy="162" r="6"/><text x="' + (mx + 10) + '" y="' + (ly + 14) + '" style="font-weight:500;fill:#c9ccd4">' + d.short + '</text></g>';
      return;
    }
    var x1 = X(d.start), x2 = Math.min(X(d.end), d.end > '2026-12' ? X(d.end) : X(d.end)), w = Math.max(x2 - x1, 26), yy = laneY[d.lane];
    var fits = d.short.length * 7.4 + 18 < w;
    var fill = C[d.lane], open = d.end > '2026-12';
    svg += '<g class="step" ' + on + '><rect x="' + x1 + '" y="' + yy + '" width="' + w + '" height="30" fill="' + fill + '" fill-opacity="' + (open ? .55 : .9) + '"/>' +
      '<text x="' + (fits ? x1 + 10 : x1) + '" y="' + (fits ? yy + 20 : yy - 8) + '"' + (fits ? '' : ' style="fill:' + fill + '"') + '>' + d.short + '</text></g>';
  });
  svg += '</svg>';
  host.innerHTML = svg;
  var scroller = host; scroller.scrollLeft = scroller.scrollWidth;
  var order = D.slice().sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0; });
  var cur;
  function pick(id, scroll) {
    var d = D.filter(function (x) { return x.id === id; })[0]; cur = id;
    host.querySelectorAll('.step').forEach(function (g) { g.classList.toggle('on', g.dataset.id === id); });
    var li = (d.items || []).map(function (i) { return '<li>' + i + '</li>'; }).join('');
    det.innerHTML = '<div class="when">' + d.when + (d.place ? '<br>' + d.place : '') + '</div><div class="fadein"><span class="kind" style="background:' + (d.lane === 'Milestone' ? '#1c2230' : C[d.lane]) + (d.lane === 'Study' || d.lane === 'Milestone' ? '' : ';color:#16181d') + '">' + d.lane + '</span><h3>' + d.title + '</h3>' + (d.org ? '<p class="org">' + d.org + '</p>' : '') + (d.note ? '<p class="soft" style="margin-bottom:10px">' + d.note + '</p>' : '') + (li ? '<ul>' + li + '</ul>' : '') + (d.groups || []).map(function (g) { return '<h4 class="grp">' + g[0] + '</h4><ul>' + g[1].map(function (i) { return '<li>' + i + '</li>'; }).join('') + '</ul>'; }).join('') +
      '<div class="steps-nav"><button type="button" id="prev">Earlier step</button><button type="button" id="next">Later step</button></div></div>';
    var k = order.indexOf(d);
    var pb = document.getElementById('prev'), nb = document.getElementById('next');
    pb.disabled = k === 0; nb.disabled = k === order.length - 1;
    pb.onclick = function () { pick(order[k - 1].id, true); };
    nb.onclick = function () { pick(order[k + 1].id, true); };
    if (scroll) {
      var g = host.querySelector('[data-id="' + id + '"]'), bb = g.getBBox();
      host.scrollTo({ left: bb.x - host.clientWidth / 2 + bb.width / 2, behavior: 'smooth' });
    }
  }
  host.addEventListener('click', function (e) { var g = e.target.closest('.step'); if (g) pick(g.dataset.id); });
  host.addEventListener('keydown', function (e) { var g = e.target.closest('.step'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(g.dataset.id); } });
  pick(window.STEP_START || order[order.length - 1].id);
})();

/* ---------------- home: same sensor, two people ---------------- */
(function () {
  var box = document.getElementById('story'); if (!box) return;
  var svg = box.querySelector('svg'), cap = box.querySelector('.caption');
  var W = 520, X0 = 40, X1 = 505, Y = function (v) { return 280 - v * 240; };
  var ts = .38, te = .74; // stress task window as fraction of time
  function curve(base, rise, seed) {
    var pts = [], r = seed;
    for (var i = 0; i <= 120; i++) {
      var f = i / 120, on = f < ts ? 0 : f < te ? 1 - Math.exp(-(f - ts) * 14) : Math.exp(-(f - te) * 9) * (1 - Math.exp(-(te - ts) * 14));
      r = (r * 9301 + 49297) % 233280;
      var wob = .012 * Math.sin(f * 40 + seed) + (r / 233280 - .5) * .01;
      pts.push([X0 + f * (X1 - X0), Y(base + rise * on + wob)]);
    }
    return pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
  }
  var A = { base: .34, rise: .5 }, B = { base: .1, rise: .2 }, G = .62, P = B.base + .1;
  var xs = X0 + ts * (X1 - X0), xe = X0 + te * (X1 - X0);
  svg.innerHTML =
    '<rect class="task" x="' + xs + '" y="30" width="' + (xe - xs) + '" height="252"/>' +
    '<text class="tl" x="' + (xs + 8) + '" y="22">Event</text><text class="tl" x="' + X0 + '" y="22">Before</text><text class="tl" x="' + (xe + 8) + '" y="22">After</text>' +
    '<line class="axis" x1="' + X0 + '" x2="' + X1 + '" y1="282" y2="282"/>' +
    '<text class="tl" x="' + X0 + '" y="302">Same wearable sensor, two people</text>' +
    '<path class="pa draw2" pathLength="1" d="' + curve(A.base, A.rise, 3) + '"/>' +
    '<path class="pb draw2" pathLength="1" d="' + curve(B.base, B.rise, 7) + '"/>' +
    '<text class="who" x="' + (X1 + 6) + '" y="' + (Y(A.base) + 4) + '" fill="#6b8afd">A</text>' +
    '<text class="who" x="' + (X1 + 6) + '" y="' + (Y(B.base) + 4) + '" fill="#ff8fa3">B</text>' +
    // stage 1: one generic threshold
    '<g class="stage st1"><line class="gen" x1="' + X0 + '" x2="' + X1 + '" y1="' + Y(G) + '" y2="' + Y(G) + '"/>' +
    '<text class="tl" x="' + X0 + '" y="' + (Y(G) - 8) + '" style="fill:#f4f1f1">Threshold for everyone</text>' +
    '<text class="lab" x="' + (xs + 60) + '" y="' + (Y(A.base + A.rise) - 12) + '" fill="#6b8afd">A: change detected</text></g>' +
    '<g class="stage st1 miss"><text class="lab" x="' + (xs + 60) + '" y="' + (Y(B.base + B.rise) - 12) + '" fill="#ff8fa3">B: missed</text></g>' +
    // stage 2: B's personal line
    '<g class="stage st2"><line class="per" id="perline" x1="' + X0 + '" x2="' + X1 + '" y1="' + Y(G) + '" y2="' + Y(G) + '"/>' +
    '<text class="tl" id="pertext" x="' + X0 + '" y="' + (Y(P) - 8) + '" style="fill:#ff8fa3">Threshold for B</text>' +
    '<text class="lab" x="' + (xs + 60) + '" y="' + (Y(B.base + B.rise) - 12) + '" fill="#ff8fa3">B: change detected</text></g>';
  var C = [
    'Two people wearing the same sensor can produce very different signals.',
    'A model built for everyone uses one threshold. It catches A\u2019s change but misses B\u2019s.',
    'Adapting the model with a little of B\u2019s own data catches B\u2019s change too.'
  ];
  var timers = [], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var per = function (v) { var l = svg.querySelector('#perline'); l.setAttribute('y1', Y(v)); l.setAttribute('y2', Y(v)); };
  function animateLine(from, to, ms) {
    var t0 = performance.now();
    (function f(now) { var k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3); per(from + (to - from) * e); if (k < 1) requestAnimationFrame(f); })(t0);
  }
  function play() {
    timers.forEach(clearTimeout); timers = [];
    box.classList.remove('go', 's1', 's2'); per(G); cap.innerHTML = C[0];
    if (still) { box.classList.add('go', 's1', 's2'); per(P); cap.innerHTML = C[2]; return; }
    void box.offsetWidth; box.classList.add('go');
    timers.push(setTimeout(function () { box.classList.add('s1'); cap.innerHTML = C[1]; }, 2600));
    timers.push(setTimeout(function () { box.classList.add('s2'); cap.innerHTML = C[2]; animateLine(G, P, 1400); }, 6200));
  }
  box.querySelector('button').addEventListener('click', play);
  play();
})();
