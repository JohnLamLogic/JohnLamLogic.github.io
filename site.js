(function () {
  'use strict';
  var root = document.documentElement;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function $(id) { return document.getElementById(id); }

  /* ---------- language: every translated element carries its German in data-de ---------- */
  var lang = get('lang') === 'de' ? 'de' : 'en';
  function paint() {
    document.querySelectorAll('[data-de]').forEach(function (el) {
      if (el._en === undefined) el._en = el.innerHTML;
      el.innerHTML = lang === 'de' ? el.dataset.de : el._en;
    });
    root.lang = lang;
    var t = document.querySelector('title');
    if (t.dataset.deTitle) { t._en = t._en || document.title; document.title = lang === 'de' ? t.dataset.deTitle : t._en; }
    if ($('lang')) {
      $('lang').textContent = lang === 'de' ? 'EN' : 'DE';
      $('lang').setAttribute('aria-label', lang === 'de' ? 'Switch to English' : 'Auf Deutsch anzeigen');
    }
    themeLabel();
  }
  function themeLabel() {
    var b = $('theme'), dark = root.dataset.theme !== 'light';
    if (b) b.textContent = dark ? (lang === 'de' ? 'Hell' : 'Light') : (lang === 'de' ? 'Dunkel' : 'Dark');
  }
  if ($('lang')) $('lang').onclick = function () { lang = lang === 'de' ? 'en' : 'de'; put('lang', lang); paint(); layoutSoon(); };
  if ($('theme')) $('theme').onclick = function () {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light'; put('theme', root.dataset.theme); themeLabel();
  };

  /* ---------- menu ---------- */
  var menu = $('menu'), burger = $('burger');
  function shut() { if (menu) { menu.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); } }
  if (burger) {
    burger.onclick = function () { burger.setAttribute('aria-expanded', String(menu.classList.toggle('open'))); };
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) shut(); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('open')) { shut(); burger.focus(); } });
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) menu.querySelectorAll('a').forEach(function (a) { a.classList.toggle('on', a.hash === '#' + e.target.id); });
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    document.querySelectorAll('main>section[id]').forEach(function (s) { spy.observe(s); });
  }

  /* ---------- email: many computers have no mail app set up, so a plain mailto link does nothing there.
     With a mouse, offer copy, Gmail and the mail app; phones keep the direct link. ---------- */
  var mailbox = $('mailbox'), opener = null;
  if (mailbox && matchMedia('(hover:hover) and (pointer:fine)').matches) {
    var addr = 'JohnathonRLamoreaux@gmail.com', copy = $('copy'), told = $('copied');
    var closeMail = function (back) { if (mailbox.hidden) return; mailbox.hidden = true; if (back && opener) opener.focus(); };
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="mailto:"]');
      if (a && !mailbox.contains(a)) {
        e.preventDefault(); if (!mailbox.hidden && opener === a) return closeMail();
        opener = a; told.hidden = true; copy.hidden = false; mailbox.hidden = false;
        var r = a.getBoundingClientRect(), h = mailbox.offsetHeight, below = r.bottom + h + 16 < innerHeight;
        mailbox.style.left = Math.max(12, Math.min(r.left, innerWidth - mailbox.offsetWidth - 24)) + scrollX + 'px';
        mailbox.style.top = (below ? r.bottom + 8 : r.top - h - 8) + scrollY + 'px';
        copy.focus({ preventScroll: true });
      } else if (!mailbox.contains(e.target)) closeMail();
    });
    addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMail(true); });
    copy.onclick = function () {
      var done = function () { copy.hidden = true; told.hidden = false; }, pick = function () { var r = document.createRange(); r.selectNodeContents($('addr')); var g = getSelection(); g.removeAllRanges(); g.addRange(r); };
      if (navigator.clipboard) navigator.clipboard.writeText(addr).then(done, pick); else pick();
    };
  }

  /* ---------- analytics: nothing loads from Google until the visitor says yes ---------- */
  var GA = 'G-FHGCM4R4YW', box = $('consent');
  function loadGA() {
    if (window.gtag) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag('js', new Date()); gtag('config', GA);
    var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA;
    document.head.appendChild(s);
  }
  function clearGA() {
    window['ga-disable-' + GA] = true;
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (n.indexOf('_ga') === 0) ['', ';domain=.' + location.hostname].forEach(function (d) { document.cookie = n + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/' + d; });
    });
  }
  if (get('consent') === 'yes') loadGA();
  else if (box && get('consent') !== 'no') box.hidden = false;
  if (box) {
    $('yes').onclick = function () { put('consent', 'yes'); box.hidden = true; window['ga-disable-' + GA] = false; loadGA(); };
    $('no').onclick = function () { put('consent', 'no'); box.hidden = true; clearGA(); };
    $('cookies').onclick = function () { box.hidden = false; $('yes').focus(); };
  }

  /* ---------- the optics ----------
     A Pellin-Broca prism (angles 90/75/135/60) in N-SF10 glass. Each colour is traced with Snell's law and
     total internal reflection, using the Schott Sellmeier coefficients; K stretches the dispersion so the
     fan is readable on a screen. A fragment shader then adds up the light, so the colours blend the way
     light does. It draws the opening once and stops: nothing runs while the visitor reads. */
  var cv = $('light'), layoutSoon = function () {};
  if (cv) {
    var K = 3.7, D = Math.PI / 180, ROT = 150.25, N = 40, hero = cv.parentNode, svg = $('guides');
    var B = [1.62153902, .256287842, 1.64447552], C = [.0122241457, .0595736775, 147.468793];
    var sell = function (l) { var L = l * l / 1e6; return Math.sqrt(1 + B.reduce(function (a, b, i) { return a + b * L / (L - C[i]); }, 0)); };
    var P = [[0, 0], [1, 0], [.75508, .914054], [0, 1.35]], pc = [.43877, .56601], n0 = sell(550), waves = [];
    for (var q = 0, w = 432; q < N; q++) {                       /* even steps in index give an evenly lit fan */
      var want = sell(432) + (sell(675) - sell(432)) * q / (N - 1);
      while (w < 675 && sell(w) > want) w += .25;
      waves.push({ n: n0 + K * (want - n0), c: linear(w) });
    }
    var sum = [0, 0, 0]; waves.forEach(function (v) { v.c.forEach(function (x, i) { sum[i] += x; }); });
    waves.forEach(function (v) { v.c = v.c.map(function (x, i) { return x / sum[i]; }); });   /* all together: white */

    /* wavelength to linear sRGB through the CIE 1931 curves (Wyman, Sloan and Shirley fit) */
    function linear(l) {
      function e(m, a, b) { var t = (l - m) * (l < m ? a : b); return Math.exp(-.5 * t * t); }
      var x = .362 * e(442, .0624, .0374) + 1.056 * e(599.8, .0264, .0323) - .065 * e(501.1, .049, .0382),
        y = .821 * e(568.8, .0213, .0247) + .286 * e(530.9, .0613, .0322), z = 1.217 * e(437, .0845, .0278) + .681 * e(459, .0385, .0725);
      var c = [3.2406 * x - 1.5372 * y - .4986 * z, -.9689 * x + 1.8758 * y + .0415 * z, .0557 * x - .204 * y + 1.057 * z];
      var lo = Math.min(0, c[0], c[1], c[2]); return c.map(function (v) { return v - lo * .85 > 0 ? v - lo * .85 : 0; });
    }

    var W, H, S, bx, by, facet, V, rays, taps, small;
    /* solved with the beam travelling along +y, then x and y are swapped for the screen */
    function verts() {
      var c = Math.cos(ROT * D), s = Math.sin(ROT * D);
      return P.map(function (p) { var x = (p[0] - pc[0]) * S, y = (p[1] - pc[1]) * S; return [by + x * c - y * s, bx + x * s + y * c]; });
    }
    function trace(n) {
      var o = [by + .1 * S, -60], d = [0, 1], path = [[o[1], o[0]]], inside = false;
      for (var k = 0; k < 6; k++) {
        var best = null;
        for (var i = 0; i < 4; i++) {
          var a = V[i], b = V[(i + 1) % 4], ex = b[0] - a[0], ey = b[1] - a[1], q = d[0] * ey - d[1] * ex;
          if (Math.abs(q) < 1e-9) continue;
          var t = ((a[0] - o[0]) * ey - (a[1] - o[1]) * ex) / q, u = ((a[0] - o[0]) * d[1] - (a[1] - o[1]) * d[0]) / q;
          if (t > 1e-4 && u >= 0 && u <= 1 && (!best || t < best.t)) best = { t: t, x: ey, y: -ex };
        }
        if (!best) return null;
        o = [o[0] + d[0] * best.t, o[1] + d[1] * best.t]; path.push([o[1], o[0]]);
        var L = Math.hypot(best.x, best.y), nx = best.x / L, ny = best.y / L, ci = -(d[0] * nx + d[1] * ny);
        if (ci < 0) { nx = -nx; ny = -ny; ci = -ci; }
        var r = inside ? n : 1 / n, s2 = r * r * (1 - ci * ci);
        if (s2 > 1) d = [d[0] + 2 * ci * nx, d[1] + 2 * ci * ny];
        else { var m = r * ci - Math.sqrt(1 - s2); d = [r * d[0] + m * nx, r * d[1] + m * ny]; inside = !inside; if (!inside) break; }
      }
      path.push([o[1] + d[1] / d[0] * (facet - o[0]), facet]);
      return path;
    }

    function layout() {
      var h = hero.getBoundingClientRect(), a = document.querySelector('.prism').getBoundingClientRect(), chip = document.querySelector('.ports').getBoundingClientRect();
      W = h.width; H = h.height; small = innerWidth <= 860;
      S = a.width / 1.35; bx = a.left - h.left; by = a.top - h.top; facet = chip.top - h.top;
      V = verts(); rays = waves.map(function (v) { return trace(v.n); });
      var land = rays.map(function (r) { return r[4][0]; });
      taps = [0, 1, 2, 3, 4, 5, 6].map(function (i) { return land[Math.round((i + .5) / 7 * (N - 1))]; });
      guides(h);
      var mid = W * .5;
      document.querySelectorAll('.hero h1 i').forEach(function (el) {     /* lateral aberration: grows away from the axis */
        var r = el.getBoundingClientRect(); el.style.setProperty('--d', ((r.left - h.left + r.width / 2 - mid) / W * Math.min(6, W / 200)).toFixed(2));
      });
    }

    /* one waveguide per section: straight runs, equal bend radii, no crossings */
    function guides(h) {
      var out = '', left = 0, ends = [].map.call(document.querySelectorAll('.ports a span'), function (el) { var r = el.getBoundingClientRect(); return { x: r.left - h.left, r: r.right - h.left, y: r.top - h.top, m: r.top - h.top + r.height / 2 }; });
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      if (!small) left = ends.filter(function (e, i) { return e.x + 5 < taps[i]; }).length;
      ends.forEach(function (e, i) {
        var x0 = taps[i], d, x1, y1;
        if (small) {
          x1 = e.r + 16; y1 = e.m; var r = 12;
          d = 'M' + x0 + ' ' + facet + 'V' + (y1 - r) + 'q0 ' + r + ' ' + -r + ' ' + r + 'H' + x1;
        } else {
          x1 = e.x + 5; y1 = e.y - 16;
          var go = x1 < x0 ? -1 : 1, lev = facet + 26 + (go < 0 ? i : 6 - i) * 9, b = 9, dx = Math.abs(x1 - x0);
          if (dx < 2 * b) d = 'M' + x0 + ' ' + facet + 'V' + (facet + 26) + 'C' + x0 + ' ' + (facet + 52) + ' ' + x1 + ' ' + (facet + 44) + ' ' + x1 + ' ' + (facet + 70) + 'V' + y1;
          else d = 'M' + x0 + ' ' + facet + 'V' + (lev - b) + 'q0 ' + b + ' ' + go * b + ' ' + b + 'H' + (x1 - go * b) + 'q' + go * b + ' 0 ' + go * b + ' ' + b + 'V' + y1;
        }
        out += '<g data-c="' + (i + 1) + '"><path pathLength="1" d="' + d + '"/><circle cx="' + x1 + '" cy="' + y1 + '" r="5"/></g>';
      });
      svg.innerHTML = out;
    }

    var FS = 'precision highp float;uniform vec2 R;uniform float sc,S,F,front,amt,foc,bw;uniform vec2 V[4];uniform vec4 A[' + N + '];uniform vec4 Q[' + N + '];uniform vec3 col[' + N + '];uniform vec2 E;' +
      'float seg(vec2 p,vec2 a,vec2 b,out float t){vec2 e=b-a;t=clamp(dot(p-a,e)/dot(e,e),0.,1.);return length(p-a-e*t);}' +
      'float prof(float d,float w){return exp(-d*d/(w*w))+.017/pow(1.+d*d/(w*w*26.),1.7);}' +
      'float poly(vec2 p,out vec2 n){float d=-1e9;for(int i=0;i<4;i++){vec2 a=V[i],b=i==3?V[0]:V[i==0?1:i==1?2:3];vec2 e=normalize(b-a),m=vec2(e.y,-e.x);if(dot(m,V[0]+V[1]+V[2]+V[3]-4.*a)>0.)m=-m;float k=dot(p-a,m);if(k>d){d=k;n=m;}}return d;}' +
      'float on(float s){return smoothstep(0.,60.,front-s);}' +
      'void main(){vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/sc;vec3 L=vec3(0.);float t,d;' +
      'float l0=E.x+60.;d=seg(p,vec2(-60.,E.y),E,t);L+=vec3(2.6)*prof(d,bw)*on(l0*t);' +
      'if(p.x>E.x-S*1.3&&p.y<F){for(int i=0;i<' + N + ';i++){vec2 a=A[i].xy,b=A[i].zw,c=Q[i].xy;float g=mix(1.,.1+2.6*exp(-pow((float(i)-foc)/3.2,2.)),amt);' +
      'float l1=length(a-E),l2=length(b-a),l3=length(c-b),I=prof(seg(p,E,a,t),bw)*on(l0+l1*t);I+=prof(seg(p,a,b,t),bw)*on(l0+l1+l2*t);' +
      'd=seg(p,b,c,t);float w=mix(bw,bw*2.+l3*.012,t);I+=step(.0001,t)*prof(d,w)*mix(1.,2.3,t)*on(l0+l1+l2+l3*t);L+=col[i]*I*2.6*g;}}' +
      'vec2 n;d=poly(p,n);float bev=S*.05;vec3 G=vec3(0.);' +
      'if(d<2.){float lit=dot(n,normalize(vec2(-.5,-.85)));float in0=smoothstep(.8,-.8,d);float b=smoothstep(-bev-.7,-bev+.7,d)*in0;' +
      'G+=in0*vec3(.016,.014,.04)*(1.3-(p.y-E.y)/S*.6);G+=b*(vec3(.05,.045,.11)+vec3(.30,.29,.42)*pow(max(lit,0.),1.5)+vec3(.05,.05,.1)*max(-lit,0.));' +
      'vec2 k;float dr=poly(p+vec2(.9,.4),k),db=poly(p-vec2(.9,.4),k);G+=.55*vec3(exp(-dr*dr*1.1),exp(-d*d*1.1),exp(-db*db*1.1));G+=.10*exp(-pow(d+bev,2.));L*=1.+b*.5;}' +
      'vec3 x=vec3(.00386,.00245,.0159)+G+L;x=mix(x,vec3(dot(x,vec3(.3,.5,.2))),smoothstep(1.2,5.,max(x.r,max(x.g,x.b)))*.5);' +
      'x=1.-exp(-x*1.35);x=mix(x*12.92,1.055*pow(max(x,0.0001),vec3(1./2.4))-.055,step(.0031,x));' +
      'x+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(x,1.);}';
    var gl = cv.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true }), U = {}, g2;
    if (gl) {
      var pr = gl.createProgram();
      [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, FS]].forEach(function (s) {
        var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); gl.attachShader(pr, o);
      });
      gl.linkProgram(pr); gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
      ['R', 'sc', 'S', 'F', 'front', 'amt', 'foc', 'bw', 'V', 'A', 'Q', 'col', 'E'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
      gl.uniform3fv(U.col, new Float32Array([].concat.apply([], waves.map(function (v) { return v.c; }))));
    } else g2 = cv.getContext('2d');

    function size() {
      var dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(W * dpr), h = Math.round(H * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      if (!gl) return;
      gl.viewport(0, 0, w, h); gl.uniform2f(U.R, w, h); gl.uniform1f(U.sc, dpr); gl.uniform1f(U.S, S); gl.uniform1f(U.F, facet); gl.uniform1f(U.bw, Math.max(2, S * .013));
      gl.uniform2fv(U.V, new Float32Array([].concat.apply([], V.map(function (p) { return [p[1], p[0]]; }))));
      gl.uniform2f(U.E, rays[0][1][0], rays[0][1][1]);
      gl.uniform4fv(U.A, new Float32Array([].concat.apply([], rays.map(function (r) { return r[2].concat(r[3]); }))));
      gl.uniform4fv(U.Q, new Float32Array([].concat.apply([], rays.map(function (r) { return r[4].concat([0, 0]); }))));
    }
    var front = 1e5, amt = 0, want2 = 0, foc = 0, raf = 0, t0 = 0, total = 1;
    function draw() {
      if (gl) { gl.uniform1f(U.front, front); gl.uniform1f(U.amt, amt); gl.uniform1f(U.foc, foc); gl.drawArrays(gl.TRIANGLES, 0, 3); return; }
      var k = cv.width / W; g2.setTransform(k, 0, 0, k, 0, 0); g2.clearRect(0, 0, W, H); g2.globalCompositeOperation = 'lighter';   /* no WebGL: plain strokes */
      rays.forEach(function (r, i) { var m = Math.max.apply(0, waves[i].c); g2.strokeStyle = 'rgba(' + waves[i].c.map(function (v) { return Math.round(255 * Math.sqrt(v / m)); }) + ',.22)'; g2.lineWidth = 4; g2.beginPath(); r.forEach(function (p, j) { g2[j ? 'lineTo' : 'moveTo'](p[0], p[1]); }); g2.stroke(); });
      g2.globalCompositeOperation = 'source-over'; g2.strokeStyle = '#8f86c8'; g2.beginPath(); V.forEach(function (p, j) { g2[j ? 'lineTo' : 'moveTo'](p[1], p[0]); }); g2.closePath(); g2.stroke();
    }
    function frame(now) {
      raf = 0; var more = false;
      if (front < 1e5) {
        if (!t0) t0 = now;
        var u = Math.min(1, (now - t0) / 1500); front = total * (1 - Math.pow(1 - u, 2.2));
        if (u < 1) more = true; else { front = 1e5; svg.classList.add('lit'); }
      }
      if (Math.abs(want2 - amt) > .01) { amt += (want2 - amt) * .16; more = true; } else amt = want2;
      draw(); if (more) raf = requestAnimationFrame(frame);
    }
    function go() { if (!raf) raf = requestAnimationFrame(frame); }
    layoutSoon = function () { layout(); size(); draw(); };
    var still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    function start() {
      layout(); size(); total = W * .8 + S * 3 + H;
      if (still || document.hidden) { svg.classList.add('lit'); draw(); } else { front = 0; go(); }
      var first = true; new ResizeObserver(function () { if (first) first = false; else { layout(); size(); go(); } }).observe(hero);
    }
    (document.fonts && document.fonts.load ? Promise.race([Promise.all([document.fonts.load('500 40px Jost'), document.fonts.load('400 17px Plex')]), new Promise(function (r) { setTimeout(r, 1200); })]) : Promise.resolve()).then(start, start);
    /* point at a section and the prism shows you its colour */
    document.querySelectorAll('.ports a').forEach(function (a, i) {
      function set(v) { return function () { want2 = v; if (v) foc = (i + .5) / 7 * (N - 1); svg.classList.toggle('one', !!v); if (v) svg.children[i] && svg.children[i].classList.add('me'); else [].forEach.call(svg.children, function (c) { c.classList.remove('me'); }); if (still) amt = v; go(); }; }
      a.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { set(0)(); set(1)(); } }); a.addEventListener('pointerleave', set(0)); a.addEventListener('focus', function () { if (a.matches(':focus-visible')) set(1)(); }); a.addEventListener('blur', set(0));
    });
  }

  /* ---------- the Etch-A-Sketch project, playable ---------- */
  var et = $('etch');
  if (et) {
    var c = et.getContext('2d'), last = null, X = 160, pad = et.getBoundingClientRect(), Y = Math.round(X * pad.height / pad.width) || 74;
    et.width = X; et.height = Y;                                              /* 1 bit per pixel, like the FPGA frame buffer */
    /* one unbroken line, as the toy demands: in from the left, around a chip and its pins, out to the right */
    var mx = X / 2, my = Y >> 1, r = Math.min(24, my - 12), seed = [[0, my], [mx - r, my]], pins = function () {
      for (var p = -3; p <= 3; p++) { var a = p * 6 - 1.5, b = p * 6 + 1.5; [[a, r], [a, r + 6], [b, r + 6], [b, r]].forEach(function (q) { seed.push([mx + q[0], my - q[1]]); }); }
    };
    seed.push([mx - r, my - r]); pins(); seed.push([mx + r, my - r], [mx + r, my + r]);
    for (var p = 3; p >= -3; p--) seed.push([mx + p * 6 + 1.5, my + r], [mx + p * 6 + 1.5, my + r + 6], [mx + p * 6 - 1.5, my + r + 6], [mx + p * 6 - 1.5, my + r]);
    seed.push([mx - r, my + r], [mx - r, my], [mx - 10, my], [mx - 10, my - 10], [mx + 10, my - 10], [mx + 10, my + 10], [mx - 10, my + 10], [mx - 10, my], [X, my]);
    seed = seed.map(function (q) { return [Math.floor(q[0]), Math.floor(q[1])]; });
    var line = function (a, b) {
      var dx = Math.abs(b[0] - a[0]), dy = -Math.abs(b[1] - a[1]), sx = a[0] < b[0] ? 1 : -1, sy = a[1] < b[1] ? 1 : -1, e = dx + dy, x = a[0], y = a[1];
      c.fillStyle = '#e9fff7'; for (;;) { c.fillRect(x, y, 1, 1); if (x === b[0] && y === b[1]) break; var e2 = 2 * e; if (e2 >= dy) { e += dy; x += sx; } if (e2 <= dx) { e += dx; y += sy; } }
    };
    var wipe = function () { c.fillStyle = '#0a2a24'; c.fillRect(0, 0, X, Y); last = null; };
    wipe(); for (var z = 1; z < seed.length; z++) line(seed[z - 1], seed[z]);
    var touched = false, at = function (e) { var r = et.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * X), Math.floor((e.clientY - r.top) / r.height * Y)]; };
    et.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; var p = at(e); if (!touched) { wipe(); touched = true; } if (last) line(last, p); last = p; });
    et.addEventListener('pointerleave', function () { last = null; });
    $('shake').onclick = function () { wipe(); touched = true; };
  }
  paint();
})();
