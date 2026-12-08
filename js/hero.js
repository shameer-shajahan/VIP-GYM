/* ==========================================================================
   VIP Gym hero: a procedural LED pixel board.

   Every scene is drawn from code (text, vector shapes, and the logo's 1-bit
   mask from js/hero-logo.js; no photos) onto a hidden canvas, sampled into a
   fine grid, and shown as small square pixels that flow from scene to scene.

   window.VIPHero(canvas, { reduce, delay, onFrame }) returns
   { frames, index, goTo(i), next(), setScroll(p), setVisible(v) } or null.
   ========================================================================== */
(function () {
  'use strict';

  const HOLD = 5600;          // ms each scene stays before the next one
  const FIRST_HOLD = 3600;    // first scene, counted from the intro delay
  const MORPH = 1150;         // ms one pixel takes to travel
  const STAGGER = 620;        // ms spread of the left-to-right sweep
  const SS = 3;               // supersampling of the hidden drawing canvas
  const FONT = '"Big Shoulders Display", "Archivo Black", Impact, "Arial Narrow", sans-serif';

  // colour codes used while drawing the scenes (sampled back afterwards)
  const C_WHITE = 0, C_RED = 1, C_BLINK = 2;
  const INK = ['#fff', '#f00', '#0f0'];
  // colours on screen: white, red, then the brighter tones of the passing sheen
  const PAINT = ['#f6f6f2', '#e3192f', '#ffffff', '#ff5466'];
  const OFF = 'rgba(243,243,239,.075)';

  /* ---------- the logo, from the 1-bit mask in js/hero-logo.js ---------- */
  let logoCanvas = null;
  function logoMask() {
    const L = window.VIP_LOGO;
    if (logoCanvas || !L) return logoCanvas;
    const bin = atob(L.bits);
    const c = document.createElement('canvas');
    c.width = L.w; c.height = L.h;
    const x = c.getContext('2d');
    const img = x.createImageData(L.w, L.h), d = img.data;
    for (let i = 0, n = L.w * L.h; i < n; i++) {
      if (bin.charCodeAt(i >> 3) & (128 >> (i & 7))) { const p = i * 4; d[p] = d[p + 1] = d[p + 2] = d[p + 3] = 255; }
    }
    x.putImageData(img, 0, 0);     // built from data, so the canvas stays readable
    return (logoCanvas = c);
  }

  /* ---------- live Dubai time for the clock scene ---------- */
  const dubaiFmt = (() => {
    try { return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', hour: '2-digit', minute: '2-digit', hour12: false }); }
    catch (e) { return null; }
  })();
  function dubaiHM() {
    const d = new Date();
    if (dubaiFmt && dubaiFmt.formatToParts) {
      const parts = dubaiFmt.formatToParts(d);
      const get = t => (parts.find(p => p.type === t) || {}).value || '00';
      return [get('hour').replace('24', '00'), get('minute')];
    }
    return [String(d.getHours()).padStart(2, '0'), String(d.getMinutes()).padStart(2, '0')];
  }

  /* ---------- scenes (drawn in a 100 x 100 unit box) ---------- */
  const SCENES = [
    {
      label: 'Since 2002',
      draw(D) {
        D.text([['VIP', C_WHITE]], 12, 58);
        D.text([['SINCE 2002', C_RED]], 78, 11, { track: 0.16 });
      }
    },
    {
      label: 'Free weights',
      draw(D) {
        D.shape(g => {
          g.fillStyle = INK[C_WHITE];
          g.fillRect(19, 46.5, 62, 7);           // bar
          g.fillRect(15.5, 39, 4.5, 22);         // collars
          g.fillRect(80, 39, 4.5, 22);
          g.fillRect(0, 44.5, 2.5, 11);          // sleeve ends
          g.fillRect(97.5, 44.5, 2.5, 11);
          g.fillStyle = INK[C_RED];
          D.round(g, 7.5, 23, 7, 54, 1.6);       // big plates
          D.round(g, 85.5, 23, 7, 54, 1.6);
          D.round(g, 2, 31, 4.5, 38, 1.3);       // small plates
          D.round(g, 93.5, 31, 4.5, 38, 1.3);
        });
      }
    },
    {
      label: 'Open 24/7',
      draw(D) {
        D.text([['OPEN', C_RED]], 10, 13, { track: 0.22 });
        D.text([['24/7', C_WHITE]], 31, 58);
      }
    },
    {
      label: 'Dubai time',
      clock: true,
      draw(D) {
        const [h, m] = dubaiHM();
        D.text([[h, C_WHITE], [':', C_BLINK], [m, C_WHITE]], 16, 52);
        D.text([['DUBAI TIME', C_RED]], 77, 11, { track: 0.16 });
      }
    },
    {
      label: 'VIP Gym',
      need: 0.34,                                 // keep the thin lines of the figure
      available: () => !!window.VIP_LOGO,
      draw(D) {
        const m = logoMask();
        if (!m) return;
        const h = 96, w = h * m.width / m.height;
        D.shape(g => {
          g.imageSmoothingEnabled = true;
          g.imageSmoothingQuality = 'high';
          g.drawImage(m, 50 - w / 2, 2, w, h);
        });
      }
    },
    {
      label: 'Cardio',
      draw(D) {
        const pts = [[0, 58], [24, 58], [29, 50], [34, 58], [41, 58], [48, 16], [56, 86], [62, 58], [70, 58], [76, 48], [82, 58], [100, 58]];
        const w = Math.min(D.maxW, 150), x0 = 50 - w / 2;
        D.shape(g => {
          g.strokeStyle = INK[C_RED];
          g.lineWidth = 4.4;
          g.lineJoin = 'miter'; g.miterLimit = 12; g.lineCap = 'butt';
          g.beginPath();
          pts.forEach(([x, y], i) => (i ? g.lineTo(x0 + x / 100 * w, y) : g.moveTo(x0 + x / 100 * w, y)));
          g.stroke();
          g.fillStyle = INK[C_WHITE];             // the leading point of the trace
          g.fillRect(x0 + w - 3.2, 54.6, 6.8, 6.8);
        });
      }
    }
  ];

  /* ---------- engine ---------- */
  window.VIPHero = function (canvas, opts) {
    const ctx = canvas && canvas.getContext && canvas.getContext('2d');
    if (!ctx || typeof Path2D === 'undefined') return null;
    opts = opts || {};
    const reduce = !!opts.reduce;
    const onFrame = opts.onFrame || function () {};
    const t0 = performance.now();
    const startAt = t0 + (opts.delay || 0);
    const LIST = SCENES.filter(s => !s.available || s.available());

    const art = document.createElement('canvas');
    const g = art.getContext('2d', { willReadFrequently: true });
    const bg = document.createElement('canvas');

    // grid, in device pixels
    let W = 0, H = 0, cell = 4, pix = 3, cols = 0, rows = 0, ox = 0, oy = 0;
    let acx = 0, acy = 0;            // art centre, in cells
    let built = false, fontsReady = false;
    let scenes = [];                 // per scene: { n, x: Int16Array, y, c: Uint8Array }

    // particles
    let cap = 0, n = 0;
    let fx, fy, fs, tx, ty, ts, ax, ay, dl, sdx, sdy, fc, tc;
    let morphing = false, morphAt = 0;

    // reduced motion shows "Open 24/7" and stays there
    let index = reduce ? Math.max(0, LIST.findIndex(s => s.label === 'Open 24/7')) : 0;
    let visible = true, scroll = 0, scrollDirty = false;
    let raf = 0, lastDraw = 0, timer = 0, nextAt = 0, remain = 0;
    let lastClock = '';
    const twinkles = [];

    function alloc(size) {
      cap = size;
      fx = new Float32Array(cap); fy = new Float32Array(cap); fs = new Float32Array(cap);
      tx = new Float32Array(cap); ty = new Float32Array(cap); ts = new Float32Array(cap);
      ax = new Float32Array(cap); ay = new Float32Array(cap); dl = new Float32Array(cap);
      sdx = new Float32Array(cap); sdy = new Float32Array(cap);
      fc = new Uint8Array(cap); tc = new Uint8Array(cap);
      for (let i = 0; i < cap; i++) { sdx[i] = Math.random() * 2 - 1; sdy[i] = Math.random() * 2 - 1; }
      n = 0;
    }

    /* ----- sizing ----- */
    function measure() {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const cssW = Math.max(1, Math.round(r.width)), cssH = Math.max(1, Math.round(r.height));
      W = Math.round(cssW * dpr); H = Math.round(cssH * dpr);
      canvas.width = W; canvas.height = H;
      const cssCell = cssW < 560 ? 3 : 4;
      cell = Math.max(2, Math.round(cssCell * dpr));
      pix = cell - Math.max(1, Math.round(dpr * (cssCell === 3 ? 0.85 : 1)));
      cols = Math.floor(W / cell); rows = Math.floor(H / cell);
      ox = Math.floor((W - cols * cell) / 2); oy = Math.floor((H - rows * cell) / 2);

      // the static field of unlit pixels
      bg.width = W; bg.height = H;
      const b = bg.getContext('2d');
      const tile = document.createElement('canvas');
      tile.width = tile.height = cell;
      const tg = tile.getContext('2d');
      tg.fillStyle = OFF; tg.fillRect(0, 0, pix, pix);
      b.save(); b.translate(ox, oy);
      b.fillStyle = b.createPattern(tile, 'repeat');
      b.fillRect(0, 0, cols * cell, rows * cell);
      b.restore();
    }

    function layout() {
      const stacked = window.innerWidth <= 1000;
      let box, maxCells;
      if (stacked) {
        // phones and tablets: above the headline, clear of the time pill
        acx = cols * 0.5; acy = rows * 0.36;
        box = Math.min(cols * 0.78, rows * 0.52); maxCells = cols * 0.86;
      } else {
        // desktop: right of the headline, with a margin to the edge
        acx = cols * 0.62; acy = rows * 0.5;
        box = Math.min(cols * 0.6, rows * 0.72); maxCells = (cols - acx) * 2 * 0.8;
      }
      return { box, maxCells };
    }

    /* ----- drawing a scene and sampling it into lit cells ----- */
    function buildScene(scene, L) {
      const AW = cols * SS, AH = rows * SS;
      if (art.width !== AW || art.height !== AH) { art.width = AW; art.height = AH; }
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.clearRect(0, 0, AW, AH);
      const K = L.box / 100 * SS;                       // art pixels per unit
      const X0 = acx * SS - 50 * K, Y0 = acy * SS - 50 * K;
      const maxW = L.maxCells / (L.box / 100);           // widest text, in units

      const D = {
        maxW,
        shape(fn) { g.save(); g.setTransform(K, 0, 0, K, X0, Y0); fn(g); g.restore(); },
        round(c, x, y, w, h, r) {
          if (c.roundRect) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
          else c.fillRect(x, y, w, h);
        },
        // parts: [[string, colour code], ...]; top and h (ink height) in units
        text(parts, top, h, o) {
          const track = (o && o.track) || 0;
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.textAlign = 'left'; g.textBaseline = 'alphabetic';
          g.font = `900 100px ${FONT}`;
          const str = parts.map(p => p[0]).join('');
          const m = g.measureText(str);
          const inkH = (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) || 72;
          let size = 100 * (h * K) / inkH;
          const widthAt = sz => {
            g.font = `900 ${sz}px ${FONT}`;
            if (!track) return parts.reduce((s, p) => s + g.measureText(p[0]).width, 0);
            return [...str].reduce((s, ch) => s + g.measureText(ch).width, 0) + track * sz * (str.length - 1);
          };
          let w = widthAt(size);
          const limit = maxW * K;
          let topPx = Y0 + top * K;
          if (w > limit) {                                // too wide: shrink, keep it centred
            const k = limit / w;
            topPx += (h * K) * (1 - k) / 2;
            size *= k; w = widthAt(size);
          }
          const asc = m.actualBoundingBoxAscent ? m.actualBoundingBoxAscent * size / 100 : size * 0.72;
          const base = topPx + asc;
          let x = X0 + 50 * K - w / 2;
          for (const [s, code] of parts) {
            g.fillStyle = INK[code];
            if (!track) { g.fillText(s, x, base); x += g.measureText(s).width; continue; }
            for (const ch of s) { g.fillText(ch, x, base); x += g.measureText(ch).width + track * size; }
          }
        }
      };
      scene.draw(D);

      // sample: a cell lights up when most of it is covered
      const data = g.getImageData(0, 0, AW, AH).data;
      const need = Math.ceil(SS * SS * (scene.need || 0.45));
      const xs = [], ys = [], cs = [];
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          let on = 0, red = 0, blink = 0;
          for (let v = 0; v < SS; v++) {
            let p = ((j * SS + v) * AW + i * SS) * 4;
            for (let u = 0; u < SS; u++, p += 4) {
              if (data[p + 3] < 128) continue;
              on++;
              if (data[p + 1] > 150 && data[p] < 110) blink++;
              else if (data[p + 1] < 110) red++;
            }
          }
          if (on < need) continue;
          xs.push(i); ys.push(j);
          cs.push(blink * 2 >= on ? C_BLINK : red * 2 >= on ? C_RED : C_WHITE);
        }
      }
      return { n: xs.length, x: Int16Array.from(xs), y: Int16Array.from(ys), c: Uint8Array.from(cs) };
    }

    function buildAll() {
      const L = layout();
      scenes = LIST.map(s => buildScene(s, L));
      const most = scenes.reduce((m, s) => Math.max(m, s.n), 0);
      if (cap < most * 2 + 256) alloc(most * 2 + 512);
      built = true;
    }

    /* ----- particle state at a moment ----- */
    const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    let cx = 0, cy = 0, cs = 0, cc = 0;   // scratch output of stateAt
    function stateAt(i, now) {
      if (!morphing) { cx = tx[i]; cy = ty[i]; cs = ts[i]; cc = tc[i]; return 1; }
      let t = (now - morphAt - dl[i]) / MORPH;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const e = ease(t), arc = Math.sin(Math.PI * e);
      cx = fx[i] + (tx[i] - fx[i]) * e + ax[i] * arc;
      cy = fy[i] + (ty[i] - fy[i]) * e + ay[i] * arc;
      cs = fs[i] + (ts[i] - fs[i]) * e;
      cc = t < 0.5 ? fc[i] : tc[i];
      return t;
    }

    /* ----- send the pixels to a scene ----- */
    function retarget(si, at) {
      const S = scenes[si];
      if (!S) return;
      const now = performance.now();
      at = Math.max(at || now, now);

      // keep only the pixels that are showing right now, frozen where they are
      let k = 0;
      for (let i = 0; i < n; i++) {
        stateAt(i, now);
        if (cs < 0.04) continue;
        fx[k] = cx; fy[k] = cy; fs[k] = cs; fc[k] = cc;
        sdx[k] = sdx[i]; sdy[k] = sdy[i];
        k++;
      }
      const live = k;
      if (cap < Math.max(live, S.n) + 64) {
        // grow, keeping what is on screen
        const keep = [fx.slice(0, live), fy.slice(0, live), fs.slice(0, live), fc.slice(0, live)];
        alloc(Math.max(live, S.n) * 2 + 512);
        fx.set(keep[0]); fy.set(keep[1]); fs.set(keep[2]); fc.set(keep[3]);
      }

      const sweepDir = si % 2 ? -1 : 1;
      const delayFor = x => (sweepDir > 0 ? x / cols : 1 - x / cols) * STAGGER + Math.random() * 180;
      const angle = (x, y) => Math.atan2(y - acy, x - acx);

      // order both sides around the art centre so neighbours stay neighbours
      const tAng = new Float32Array(S.n);
      for (let i = 0; i < S.n; i++) tAng[i] = angle(S.x[i], S.y[i]);
      const tOrder = Array.from({ length: S.n }, (_, i) => i).sort((a, b) => tAng[a] - tAng[b]);
      const pAng = new Float32Array(live);
      for (let i = 0; i < live; i++) pAng[i] = angle(fx[i], fy[i]);
      const pOrder = Array.from({ length: live }, (_, i) => i).sort((a, b) => pAng[a] - pAng[b]);

      const aim = (i, ti, size) => {
        tx[i] = S.x[ti]; ty[i] = S.y[ti]; ts[i] = size; tc[i] = S.c[ti];
        const dx = tx[i] - fx[i], dy = ty[i] - fy[i];
        const len = Math.hypot(dx, dy) || 1;
        const bend = (Math.random() - 0.5) * Math.min(len * 0.45, 28);
        ax[i] = -dy / len * bend; ay[i] = dx / len * bend;
        dl[i] = delayFor(tx[i]);
      };

      let end = live;
      if (live === 0) {
        // first appearance: pixels rise into place and switch on
        for (let q = 0; q < S.n; q++) {
          const i = end++;
          fx[i] = S.x[q] + (Math.random() - 0.5) * 4;
          fy[i] = S.y[q] + 18 + Math.random() * 16;
          fs[i] = 0; fc[i] = S.c[q];
          aim(i, q, 1);
          ax[i] *= 0.3; ay[i] *= 0.3;
        }
      } else if (live >= S.n) {
        // more pixels than needed: neighbours merge into the same target and fade
        let prev = -1;
        for (let j = 0; j < live; j++) {
          const q = Math.min(S.n - 1, Math.floor(j * S.n / live));
          aim(pOrder[j], tOrder[q], q !== prev ? 1 : 0);
          prev = q;
        }
      } else {
        // fewer pixels than needed: each one splits off copies that grow in
        let prev = -1;
        for (let q = 0; q < S.n; q++) {
          const j = Math.min(live - 1, Math.floor(q * live / S.n));
          const src = pOrder[j];
          if (j !== prev) { aim(src, tOrder[q], 1); prev = j; continue; }
          const i = end++;
          fx[i] = fx[src]; fy[i] = fy[src]; fs[i] = 0; fc[i] = fc[src];
          aim(i, tOrder[q], 1);
        }
      }
      n = end;
      morphAt = at;
      morphing = true;
      if (reduce) settle();
    }

    // jump straight to a scene (resizes and reduced motion)
    function place(si) {
      const S = scenes[si];
      if (cap < S.n + 64) alloc(S.n * 2 + 512);
      for (let q = 0; q < S.n; q++) {
        fx[q] = tx[q] = S.x[q]; fy[q] = ty[q] = S.y[q];
        fs[q] = ts[q] = 1; fc[q] = tc[q] = S.c[q];
      }
      n = S.n;
      morphing = false;
    }

    function settle() {
      let k = 0;
      for (let i = 0; i < n; i++) {
        if (ts[i] < 0.04) continue;
        fx[k] = tx[k] = tx[i]; fy[k] = ty[k] = ty[i];
        fs[k] = ts[k] = ts[i]; fc[k] = tc[k] = tc[i];
        sdx[k] = sdx[i]; sdy[k] = sdy[i];
        k++;
      }
      n = k;
      morphing = false;
    }

    /* ----- render ----- */
    function render(now) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(bg, 0, 0);
      if (!built) return;

      // a few idle pixels breathe
      if (!reduce) {
        while (twinkles.length < 26) twinkles.push({ i: Math.random() * cols | 0, j: Math.random() * rows | 0, at: now + Math.random() * 2400, len: 900 + Math.random() * 1400 });
        for (let k = twinkles.length - 1; k >= 0; k--) {
          const tw = twinkles[k], t = (now - tw.at) / tw.len;
          if (t >= 1) { twinkles.splice(k, 1); continue; }
          if (t <= 0) continue;
          ctx.fillStyle = `rgba(243,243,239,${(Math.sin(Math.PI * t) * 0.32).toFixed(3)})`;
          ctx.fillRect(ox + tw.i * cell, oy + tw.j * cell, pix, pix);
        }
      }

      // scrolling away scatters the pixels upward and fades them
      const p = reduce ? 0 : Math.min(1.2, scroll);
      const spread = p * p * Math.max(cols, rows) * 0.45, lift = p * rows * 0.22;
      const shrink = Math.max(0, 1 - p * 0.9);
      if (p > 0) ctx.globalAlpha = Math.max(0, 1 - p * 1.05);
      if (ctx.globalAlpha <= 0.01) { ctx.globalAlpha = 1; return; }

      const blinkOn = reduce || (Date.now() / 1000 | 0) % 2 === 0;
      // a diagonal sheen crosses the board every few seconds
      const SHEEN = 4600, BAND = 7;
      const sp = reduce ? -1 : ((now - t0) % SHEEN) / 1500;
      const sheenAt = sp >= 0 && sp <= 1 ? -BAND * 2 + sp * (cols + rows * 0.5 + BAND * 4) : -1e9;

      const paths = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
      let done = true;
      for (let i = 0; i < n; i++) {
        if (stateAt(i, now) < 1) done = false;
        const s = cs * shrink;
        if (s < 0.05) continue;
        let c = cc;
        if (c === C_BLINK) { if (!blinkOn) continue; c = C_WHITE; }
        let x = cx, y = cy;
        if (p > 0) { x += sdx[i] * spread; y += sdy[i] * spread - lift; }
        const gx = Math.round(x), gy = Math.round(y);
        if (gx < 0 || gy < 0 || gx >= cols || gy >= rows) continue;
        const sz = s >= 0.97 ? pix : Math.max(1, Math.round(pix * s));
        const off = (pix - sz) >> 1;
        const d = gx + gy * 0.5 - sheenAt;
        paths[c + (d > -BAND && d < BAND ? 2 : 0)].rect(ox + gx * cell + off, oy + gy * cell + off, sz, sz);
      }
      for (let k = 0; k < 4; k++) { ctx.fillStyle = PAINT[k]; ctx.fill(paths[k]); }
      ctx.globalAlpha = 1;
      if (morphing && done && now > morphAt) settle();
    }

    function frame(now) {
      raf = 0;
      if (!visible) return;
      if (morphing || scrollDirty || now - lastDraw >= 33) {
        render(now);
        lastDraw = now; scrollDirty = false;
      }
      raf = requestAnimationFrame(frame);
    }
    function kick() {
      if (reduce) { render(performance.now()); return; }
      if (!raf && visible) raf = requestAnimationFrame(frame);
    }

    /* ----- scheduling ----- */
    function schedule(ms) {
      clearTimeout(timer);
      if (reduce) return;
      nextAt = performance.now() + ms;
      timer = setTimeout(() => go(index + 1), ms);
    }
    function go(i) {
      index = ((i % LIST.length) + LIST.length) % LIST.length;
      if (built) retarget(index);
      onFrame(index, HOLD);
      schedule(HOLD);
      kick();
    }

    /* ----- start, once the display font is ready ----- */
    function start() {
      fontsReady = true;
      if (built) return;
      measure();
      buildAll();
      if (reduce) place(index);
      else retarget(index, startAt);
      lastClock = dubaiHM().join(':');
      kick();
    }
    const fontReady = document.fonts && document.fonts.load
      ? Promise.race([
          Promise.all([document.fonts.load(`900 100px ${FONT}`), document.fonts.ready]),
          new Promise(r => setTimeout(r, 1800))
        ])
      : Promise.resolve();
    fontReady.then(start, start);
    if (!reduce) schedule(Math.max(0, startAt - t0) + FIRST_HOLD);

    // the clock scene follows real Dubai time
    const clockIdx = LIST.findIndex(s => s.clock);
    if (clockIdx >= 0) {
      setInterval(() => {
        if (!built) return;
        const hm = dubaiHM().join(':');
        if (hm === lastClock) return;
        lastClock = hm;
        scenes[clockIdx] = buildScene(LIST[clockIdx], layout());
        if (index === clockIdx) { retarget(clockIdx); kick(); }
      }, 1000);
    }

    // rebuild the grid when the stage changes size
    let resizeT = 0, lastSize = '';
    if ('ResizeObserver' in window) {
      new ResizeObserver(() => {
        const r = canvas.getBoundingClientRect();
        const key = Math.round(r.width) + 'x' + Math.round(r.height) + '@' + (window.devicePixelRatio || 1);
        if (key === lastSize) return;
        const first = !lastSize;
        lastSize = key;
        if (first || !fontsReady || !built) return;
        clearTimeout(resizeT);
        resizeT = setTimeout(() => { measure(); buildAll(); place(index); kick(); }, 140);
      }).observe(canvas);
    }

    return {
      frames: LIST.map(s => ({ label: s.label })),
      get index() { return index; },
      goTo(i) { if (i !== index) go(i); },
      next() { go(index + 1); },
      setScroll(v) {
        const next = Math.max(0, v);
        if (next === scroll) return;
        scroll = next; scrollDirty = true;
        if (!reduce) kick();
      },
      setVisible(v) {
        v = !!v;
        if (v === visible) return;
        visible = v;
        if (!v) {
          if (raf) cancelAnimationFrame(raf);
          raf = 0;
          if (!reduce) { remain = Math.max(300, nextAt - performance.now()); clearTimeout(timer); }
        } else {
          if (!reduce) schedule(remain || HOLD);
          kick();
        }
      }
    };
  };
})();
