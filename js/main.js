/* ==========================================================================
   VIP GYM DUBAI: interactions and motion
   Content lives in js/data.js. GSAP, ScrollTrigger, Flip and Lenis load from
   a CDN; if any of them fail, the page still works without the animation.
   ========================================================================== */
(() => {
  'use strict';

  const D = window.VIP;
  if (!D) return;

  /* ---------- helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const hasFlip = hasGsap && !!window.Flip;
  const motion = hasGsap && !reduce;
  if (!motion) root.classList.add('no-motion');
  if (hasGsap) gsap.registerPlugin(ScrollTrigger, ...(hasFlip ? [Flip] : []));

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Number(n).toLocaleString('en-US', { maximumFractionDigits: 1 });
  const aed = n => 'AED ' + fmt(n);
  const wa = text => `https://wa.me/${D.site.whatsapp}?text=${encodeURIComponent(text)}`;
  const icon = (id, size = 18) => `<svg width="${size}" height="${size}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const refresh = () => hasGsap && ScrollTrigger.refresh();

  // shared UI state (declared early: the scroll handler reads it on load)
  let menuOpen = false, openEl = null, lastFocus = null;

  /* ==========================================================================
     Smooth scroll (Lenis)
     ========================================================================== */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.11, smoothWheel: true, wheelMultiplier: 1 });
    if (hasGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }

  const hdr = $('.hdr');
  const hdrH = () => hdr.offsetHeight;

  function scrollToEl(el) {
    if (!el) return;
    const top = el === document.body || el.id === 'top';
    if (lenis) lenis.scrollTo(top ? 0 : el, { offset: top ? 0 : -hdrH() + 1, duration: 1.4 });
    else if (top) window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    if (!top) {
      if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
      el.focus({ preventScroll: true });
    }
  }

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    if (!id) return;
    const target = id === 'top' ? document.body : document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    const wait = menuOpen ? 380 : openEl ? 520 : 0;
    if (menuOpen) toggleMenu(false);
    if (openEl) closeOverlay(openEl);
    setTimeout(() => scrollToEl(target), wait);
    history.replaceState(null, '', id === 'top' ? location.pathname : '#' + id);
  });

  /* ==========================================================================
     Header: solid on scroll, hides on the way down, progress bar
     ========================================================================== */
  const progress = $('.hdr__progress');
  let lastY = window.scrollY, ticking = false;
  function onScroll() {
    const y = window.scrollY;
    hdr.classList.toggle('is-solid', y > 30);
    if (!menuOpen) hdr.classList.toggle('is-hidden', y > lastY + 2 && y > 560);
    if (y < lastY - 2) hdr.classList.remove('is-hidden');
    lastY = y;
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
    ticking = false;
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  hdr.addEventListener('focusin', () => hdr.classList.remove('is-hidden'));

  // current section in nav
  const navLinks = $$('.hdr__nav a');
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      navLinks.forEach(a => a.classList.toggle('is-current', a.getAttribute('href') === '#' + en.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  navLinks.forEach(a => { const s = $(a.getAttribute('href')); if (s) io.observe(s); });

  /* ==========================================================================
     Mobile menu
     ========================================================================== */
  const burger = $('.hdr__burger');
  const menu = $('#menu');
  function toggleMenu(force) {
    menuOpen = typeof force === 'boolean' ? force : !menuOpen;
    burger.setAttribute('aria-expanded', menuOpen);
    burger.setAttribute('aria-label', menuOpen ? 'Close menu' : 'Open menu');
    hdr.classList.remove('is-hidden');
    hdr.classList.add('is-solid');
    if (menuOpen) {
      menu.hidden = false;
      root.classList.add('is-locked');
      lenis && lenis.stop();
      if (motion) {
        gsap.fromTo(menu, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: .6, ease: 'expo.inOut' });
        gsap.fromTo('.menu__nav a', { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .8, ease: 'expo.out', stagger: .05, delay: .2 });
        gsap.fromTo('.menu__foot > *', { opacity: 0 }, { opacity: 1, duration: .6, stagger: .05, delay: .45 });
      }
    } else {
      const done = () => { menu.hidden = true; onScroll(); };
      root.classList.remove('is-locked');
      lenis && lenis.start();
      if (motion) gsap.to(menu, { clipPath: 'inset(0 0 100% 0)', duration: .45, ease: 'expo.in', onComplete: done });
      else done();
    }
  }
  burger.addEventListener('click', () => toggleMenu());
  addEventListener('resize', () => { if (menuOpen && innerWidth > 1000) toggleMenu(false); });

  /* ==========================================================================
     Live Dubai clock
     ========================================================================== */
  const tf = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  function tick() {
    const t = tf.format(new Date());
    $$('[data-dubai-time]').forEach(el => { el.textContent = t; el.setAttribute('datetime', t); });
  }
  tick();
  setInterval(tick, 10000);

  /* ==========================================================================
     Hero: dot-matrix banner (engine in js/hero.js)
     ========================================================================== */
  const heroEl = $('.hero');
  const heroCanvas = $('.hero__canvas');
  const heroDots = $('.hero__dots');
  const heroLabel = $('[data-frame-label]');
  const introOn = root.classList.contains('intro-on');
  let heroBars = [];
  let hero = null;

  function setFrameUI(i, ms) {
    if (!hero) return;
    heroBars.forEach((b, k) => {
      const on = k === i;
      b.classList.toggle('is-active', on);
      if (on) { b.setAttribute('aria-current', 'true'); b.style.setProperty('--dur', (ms || 5600) / 1000 + 's'); }
      else b.removeAttribute('aria-current');
    });
    const text = hero.frames[i].label;
    if (motion && heroLabel.textContent) {
      gsap.timeline()
        .to(heroLabel, { yPercent: -100, opacity: 0, duration: .3, ease: 'power2.in' })
        .add(() => { heroLabel.textContent = text; })
        .fromTo(heroLabel, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .5, ease: 'expo.out' });
    } else heroLabel.textContent = text;
  }

  hero = window.VIPHero && window.VIPHero(heroCanvas, {
    reduce,
    delay: introOn ? 1350 : 150,
    onFrame: (i, ms) => setFrameUI(i, ms)
  }) || null;

  if (hero) {
    heroEl.classList.add('is-dots');
    heroDots.innerHTML = hero.frames.map((f, i) => `<button type="button" aria-label="Show ${esc(f.label)}"><i></i></button>`).join('');
    heroBars = $$('button', heroDots);
    if (reduce) heroDots.classList.add('is-paused');
    setFrameUI(hero.index, introOn ? 4950 : 3750);
    heroBars.forEach((b, i) => b.addEventListener('click', () => hero.goTo(i)));

    // a click or tap on the empty part of the board shows the next scene
    heroEl.addEventListener('click', e => {
      if (e.target.closest('a, button, input, .hero__text, .hero__foot')) return;
      const r = heroCanvas.getBoundingClientRect();
      if (e.clientX > r.left + r.width * (innerWidth > 1000 ? 0.25 : 0) && e.clientY > r.top && e.clientY < r.bottom) hero.next();
    });

    // pause off screen, and hold the progress bar with it
    let heroInView = true;
    const heroShow = () => {
      const on = heroInView && !document.hidden;
      hero.setVisible(on);
      heroDots.classList.toggle('is-held', !on);
    };
    new IntersectionObserver(([en]) => { heroInView = en.isIntersecting; heroShow(); }).observe(heroEl);
    document.addEventListener('visibilitychange', heroShow);
    addEventListener('scroll', () => hero.setScroll(window.scrollY / (heroEl.offsetHeight * 0.85)), { passive: true });
  }

  /* ==========================================================================
     Filter pill groups (shared by plans and shop)
     ========================================================================== */
  function moveIndicator(group) {
    const ind = $('.filters__ind', group);
    const act = $('[aria-pressed="true"]', group);
    if (!ind || !act) return;
    ind.style.left = act.offsetLeft + 'px';
    ind.style.width = act.offsetWidth + 'px';
  }
  function buildFilters(group, cats, counts, onPick) {
    if (!$('.filters__ind', group)) group.insertAdjacentHTML('afterbegin', '<span class="filters__ind" aria-hidden="true"></span>');
    group.insertAdjacentHTML('beforeend', cats.map((c, i) =>
      `<button type="button" data-filter="${c.id}" aria-pressed="${i === 0}">${esc(c.label)}${counts ? ` <small>${counts[c.id]}</small>` : ''}</button>`).join(''));
    group.addEventListener('click', e => {
      const b = e.target.closest('[data-filter]');
      if (!b || b.getAttribute('aria-pressed') === 'true') return;
      $$('[data-filter]', group).forEach(x => x.setAttribute('aria-pressed', x === b));
      moveIndicator(group);
      b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
      onPick(b.dataset.filter);
    });
    requestAnimationFrame(() => moveIndicator(group));
  }
  function flipFilter(items, show, after) {
    const apply = () => items.forEach(el => { el.hidden = !show(el); });
    if (hasFlip && motion) {
      const state = Flip.getState(items);
      apply();
      Flip.from(state, {
        duration: .65, ease: 'power3.inOut', absolute: true, scale: true, stagger: .015,
        onEnter: els => gsap.fromTo(els, { opacity: 0, scale: .9, y: 24 }, { opacity: 1, scale: 1, y: 0, duration: .55, ease: 'expo.out', stagger: .03, delay: .2 }),
        onLeave: els => gsap.to(els, { opacity: 0, scale: .9, duration: .3, ease: 'power2.in' }),
        onComplete: () => { refresh(); after && after(); }
      });
    } else { apply(); refresh(); after && after(); }
  }

  /* ==========================================================================
     Membership plans
     ========================================================================== */
  const plansById = Object.fromEntries(D.plans.map(p => [p.id, p]));
  const unitVal = v => (v >= 100 ? Math.round(v) : Math.round(v * 10) / 10);
  function unitOf(p) {
    if (p.sessions) return { v: p.price / p.sessions, per: 'a session', key: 'session' };
    if (p.months) return { v: p.price / p.months, per: p.cat === 'couple' ? 'a month for two' : 'a month', key: 'month' };
    return { v: p.price / p.days, per: 'a day', key: 'day' };
  }
  const best = {};
  D.plans.forEach(p => {
    const u = unitOf(p);
    if (u.key === 'day') return;
    if (!best[p.cat] || u.v < best[p.cat].v) best[p.cat] = { id: p.id, v: u.v, key: u.key };
  });
  function buyHref(p) {
    if (D.site.checkout === 'woocommerce' && p.wc) return `${D.site.wooBase}/cart/?add-to-cart=${p.wc}`;
    return wa(`Hello VIP Gym, I would like to buy the ${p.name} plan (${p.duration}, AED ${fmt(p.price)}).`);
  }
  const extLink = D.site.checkout === 'woocommerce' ? '' : ' target="_blank" rel="noopener"';

  function planCard(p) {
    const u = unitOf(p);
    const isBest = best[p.cat] && best[p.cat].id === p.id;
    const promo = !!p.tag;
    const unitLine = p.days === 1 ? 'Single visit, no commitment'
      : `${aed(unitVal(u.v))} ${u.per}`;
    return `<article class="plan${promo ? ' plan--promo' : ''}" data-cat="${p.cat}" data-flip-id="${p.id}">
      <div class="plan__top">${promo ? `<span class="tag">${esc(p.tag)}</span>` : ''}<span class="plan__dur">${esc(p.duration)}</span></div>
      <h3 class="plan__name">${esc(p.name)}</h3>
      <div class="plan__price"><span class="cur">AED</span><b>${fmt(p.price)}</b>${p.was ? `<s>AED ${fmt(p.was)}</s>` : ''}</div>
      <p class="plan__unit">${unitLine}${isBest ? `<span class="best">${u.key === 'month' ? 'Lowest monthly rate' : 'Lowest per-session rate'}</span>` : ''}</p>
      <ul class="plan__feat">${p.features.map(f => `<li>${icon('check', 16)}${esc(f)}</li>`).join('')}</ul>
      <div class="plan__act">
        <button class="btn btn--sm${promo ? '' : ' btn--dark'}" type="button" data-add-plan="${p.id}">Add to cart</button>
        <a class="plan__buy" href="${buyHref(p)}"${extLink}>${D.site.checkout === 'whatsapp' ? icon('wa', 16) : ''}Buy now</a>
      </div>
    </article>`;
  }

  function planDetails(p) {
    const f = p.features.join(' ');
    const pt = p.sessions || (f.match(/(\d+) PT session/) || [])[1] || 0;
    const guests = (f.match(/(\d+) guest/) || [])[1] || 0;
    return { classes: p.features.includes('Classes'), pt: +pt, guests: +guests, freeze: f.includes('30-day freeze') };
  }
  function planTable(cat) {
    const yes = `<span class="yes">${icon('check', 18)}<span class="sr-only">Included</span></span>`;
    const no = '<span class="no" aria-label="Not included">–</span>';
    const groups = D.planCategories.filter(c => c.id !== 'all' && (cat === 'all' || c.id === cat));
    const rows = groups.map(g => {
      const list = D.plans.filter(p => p.cat === g.id);
      return `<tr class="cat-row"><th colspan="9" scope="colgroup">${esc(g.label)}</th></tr>` + list.map(p => {
        const d = planDetails(p), u = unitOf(p);
        return `<tr>
          <td class="t-name">${esc(p.name)}${p.tag ? `<span class="tag">${esc(p.tag)}</span>` : ''}</td>
          <td>${esc(p.duration)}</td>
          <td class="t-price">${fmt(p.price)}</td>
          <td class="t-num">${p.days === 1 ? '–' : `${aed(unitVal(u.v))} ${u.per.replace('a ', '/ ').replace(' for two', ' (2)')}`}</td>
          <td>${d.classes ? yes : no}</td>
          <td class="t-num">${d.pt || no}</td>
          <td class="t-num">${d.guests || no}</td>
          <td>${d.freeze ? yes : no}</td>
          <td class="t-act"><button class="btn btn--sm btn--dark" type="button" data-add-plan="${p.id}">Add</button></td>
        </tr>`;
      }).join('');
    }).join('');
    return `<div class="ptable-wrap" data-lenis-prevent><table class="ptable">
      <caption class="sr-only">Membership and training plans compared. Prices in AED including VAT.</caption>
      <thead><tr><th scope="col">Plan</th><th scope="col">Duration</th><th scope="col">Price (AED)</th><th scope="col">Works out at</th><th scope="col">Classes</th><th scope="col">PT sessions</th><th scope="col">Guest passes</th><th scope="col">30-day freeze</th><th scope="col"><span class="sr-only">Add to cart</span></th></tr></thead>
      <tbody>${rows}</tbody></table></div>`;
  }

  const planGrid = $('[data-plan-grid]');
  const planTableEl = $('[data-plan-table]');
  const planBlurb = $('[data-plan-blurb]');
  let planCat = 'all', planView = 'cards';
  planGrid.innerHTML = D.plans.map(planCard).join('');
  const planCounts = { all: D.plans.length };
  D.plans.forEach(p => { planCounts[p.cat] = (planCounts[p.cat] || 0) + 1; });
  const setBlurb = cat => {
    const c = D.planCategories.find(x => x.id === cat);
    planBlurb.textContent = c && c.blurb ? c.blurb : 'Every membership, couple plan and personal training package in one place.';
  };
  setBlurb('all');

  function pickPlanCat(cat) {
    planCat = cat;
    setBlurb(cat);
    if (planView === 'table') {
      planTableEl.innerHTML = planTable(cat);
      if (motion) gsap.from($$('tbody tr', planTableEl), { opacity: 0, x: -16, duration: .5, stagger: .02, ease: 'power2.out' });
      $$('.plan', planGrid).forEach(el => { el.hidden = !(cat === 'all' || el.dataset.cat === cat); });
      refresh();
    } else {
      flipFilter($$('.plan', planGrid), el => cat === 'all' || el.dataset.cat === cat);
    }
  }
  const planFilters = $('[data-plan-filters]');
  buildFilters(planFilters, D.planCategories, planCounts, pickPlanCat);

  function setPlanView(view) {
    planView = view;
    $$('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === view));
    planGrid.hidden = view !== 'cards';
    planTableEl.hidden = view !== 'table';
    if (view === 'table') {
      planTableEl.innerHTML = planTable(planCat);
      if (motion) gsap.from($$('tbody tr', planTableEl), { opacity: 0, y: 14, duration: .5, stagger: .02, ease: 'power2.out' });
    } else if (motion) {
      gsap.fromTo($$('.plan:not([hidden])', planGrid), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .6, stagger: .03, ease: 'expo.out' });
    }
    refresh();
  }
  $$('[data-view]').forEach(b => b.addEventListener('click', () => setPlanView(b.dataset.view)));
  matchMedia('(max-width: 760px)').addEventListener('change', e => { if (e.matches && planView === 'table') setPlanView('cards'); });

  function goToPlans(cat) {
    const b = $(`[data-filter="${cat}"]`, planFilters);
    scrollToEl($('#plans'));
    if (b && b.getAttribute('aria-pressed') !== 'true') setTimeout(() => b.click(), 700);
  }

  /* ==========================================================================
     Shop products (illustrations are inline SVG so no product photos are needed)
     ========================================================================== */
  const productsById = Object.fromEntries(D.products.map(p => [p.id, p]));
  function inkFor(hex) {
    const h = hex.replace('#', '');
    const [r, g, b] = [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.55 ? '#111' : '#fff';
  }
  const WORD = (x, y, size, fill, text = 'VIP') =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-family="Big Shoulders Display, Impact, sans-serif" font-weight="900" font-size="${size}" fill="${fill}">${text}</text>`;
  const SMALL = (x, y, fill, text) =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-family="Archivo, Arial, sans-serif" font-weight="700" font-size="7.5" letter-spacing="1.4" fill="${fill}">${text}</text>`;
  const ART = {
    tub: (t, ink) => `
      <rect x="50" y="32" width="100" height="24" rx="6" fill="#0c0c0e"/>
      <rect x="50" y="32" width="100" height="24" rx="6" fill="url(#g-shade)"/>
      <path d="M54 56h92v106a13 13 0 0 1-13 13H67a13 13 0 0 1-13-13z" fill="#18191d"/>
      <rect x="54" y="80" width="92" height="66" fill="${t}"/>
      ${WORD(100, 117, 34, ink)}${SMALL(100, 134, ink, 'NUTRITION')}
      <path d="M54 56h92v106a13 13 0 0 1-13 13H67a13 13 0 0 1-13-13z" fill="url(#g-shade)"/>`,
    shaker: (t, ink) => `
      <rect x="88" y="18" width="24" height="16" rx="4" fill="#0c0c0e"/>
      <rect x="64" y="32" width="72" height="28" rx="7" fill="#0c0c0e"/>
      <path d="M67 60h66l-7 108a10 10 0 0 1-10 9H84a10 10 0 0 1-10-9z" fill="${t}"/>
      <path d="M122 80h-12M122 96h-7M122 112h-12M122 128h-7M122 144h-12" stroke="${ink}" stroke-opacity=".55" stroke-width="2.2"/>
      ${WORD(92, 128, 26, ink)}
      <path d="M67 60h66l-7 108a10 10 0 0 1-10 9H84a10 10 0 0 1-10-9z" fill="url(#g-shade)"/>`,
    bottle: (t) => `
      <rect x="84" y="16" width="32" height="20" rx="5" fill="#0c0c0e"/>
      <path d="M86 36h28v10c14 6 20 15 20 28v88a14 14 0 0 1-14 14H80a14 14 0 0 1-14-14V74c0-13 6-22 20-28z" fill="${t}"/>
      <rect x="66" y="100" width="68" height="42" fill="#e3192f"/>
      ${WORD(100, 130, 28, '#fff')}
      <path d="M86 36h28v10c14 6 20 15 20 28v88a14 14 0 0 1-14 14H80a14 14 0 0 1-14-14V74c0-13 6-22 20-28z" fill="url(#g-shade)"/>`,
    tee: (t) => {
      const logo = t === '#e3192f' ? '#fff' : '#e3192f';
      return `
      <path d="M74 34 38 52 22 88l28 12 12-16v90h76V84l12 16 28-12-16-36-36-18c-4 12-14 18-26 18s-22-6-26-18z" fill="${t}" stroke="rgba(255,255,255,.16)" stroke-width="1.5"/>
      <path d="M74 34c4 12 14 18 26 18s22-6 26-18" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="3"/>
      ${WORD(100, 100, 24, logo)}${SMALL(100, 112, logo, 'GYM DUBAI')}`;
    },
    hoodie: (t) => `
      <path d="M70 42c0-17 14-28 30-28s30 11 30 28l-8 12H78z" fill="#9e0f1f"/>
      <path d="M70 42 42 56 22 152l26 6 16-62v80h72V96l16 62 26-6-20-96-28-14c-6 12-16 17-30 17s-24-5-30-17z" fill="${t}"/>
      <path d="M78 142h44l-6 20H84z" fill="rgba(0,0,0,.22)"/>
      <path d="M93 58v24M107 58v24" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>
      ${WORD(100, 122, 26, '#fff')}`,
    straps: (t) => `
      <g transform="rotate(-16 100 100)">
        <rect x="30" y="62" width="140" height="28" rx="6" fill="${t}"/>
        <rect x="30" y="62" width="46" height="28" rx="6" fill="#0c0c0e"/>
        <path d="M84 69h80M84 83h80" stroke="#fff" stroke-opacity=".35" stroke-dasharray="4 4"/>
        ${WORD(54, 82, 16, '#fff')}
      </g>
      <g transform="rotate(10 100 100)">
        <rect x="30" y="112" width="140" height="28" rx="6" fill="${t}"/>
        <rect x="30" y="112" width="46" height="28" rx="6" fill="#0c0c0e"/>
        <path d="M84 119h80M84 133h80" stroke="#fff" stroke-opacity=".35" stroke-dasharray="4 4"/>
        ${WORD(54, 132, 16, '#fff')}
      </g>`,
    belt: (t) => `
      <path d="M14 126c44-54 128-54 172 0l-16 22c-36-40-104-40-140 0z" fill="${t}" stroke="#3b3d44" stroke-width="2"/>
      <path d="M26 128c40-44 108-44 148 0" fill="none" stroke="#e3192f" stroke-width="1.6" stroke-dasharray="5 4"/>
      <rect x="84" y="70" width="36" height="32" rx="4" fill="#c9ccd2"/>
      <rect x="90" y="76" width="24" height="8" rx="2" fill="#8d9199"/>
      ${WORD(46, 118, 20, '#fff')}`,
    towel: (t) => `
      <path d="M36 104h128v44a12 12 0 0 1-12 12H48a12 12 0 0 1-12-12z" fill="#9e0f1f"/>
      <rect x="36" y="68" width="128" height="50" rx="12" fill="${t}"/>
      <rect x="36" y="84" width="128" height="7" fill="#fff" opacity=".85"/>
      <rect x="36" y="136" width="128" height="6" fill="#fff" opacity=".5"/>
      ${WORD(100, 112, 18, '#fff')}`
  };
  function productArt(p, size = '') {
    if (p.image) return `<img src="${esc(p.image)}" alt="" loading="lazy">`;
    const draw = ART[p.art] || ART.tub;
    return `<svg viewBox="0 0 200 200" ${size} aria-hidden="true">${draw(p.tone || '#e3192f', inkFor(p.tone || '#e3192f'))}</svg>`;
  }
  function productCard(p) {
    const opt = p.options;
    return `<article class="prod" data-cat="${p.cat}" data-flip-id="${p.id}">
      <div class="prod__art">${productArt(p)}</div>
      <div class="prod__body">
        <p class="prod__meta">${esc(p.size || '')}</p>
        <h3 class="prod__name">${esc(p.name)}</h3>
        <p class="prod__desc">${esc(p.desc || '')}</p>
        ${opt ? `<label class="sr-only" for="opt-${p.id}">${esc(opt.label)}</label>
          <select id="opt-${p.id}" data-opt>${opt.values.map(v => `<option>${esc(v)}</option>`).join('')}</select>` : ''}
        <div class="prod__foot">
          <p class="prod__price"><small>AED</small>${fmt(p.price)}</p>
          <button class="addbtn" type="button" data-add-product="${p.id}" aria-label="Add ${esc(p.name)} to cart">${icon('plus')}Add</button>
        </div>
      </div>
    </article>`;
  }
  const productGrid = $('[data-product-grid]');
  productGrid.innerHTML = D.products.map(productCard).join('');
  buildFilters($('[data-product-filters]'), D.productCategories, null, cat =>
    flipFilter($$('.prod', productGrid), el => cat === 'all' || el.dataset.cat === cat));

  /* ==========================================================================
     Cart (stored in this browser; checkout goes to WhatsApp)
     ========================================================================== */
  const CART_KEY = 'vip-cart-v1';
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (e) { cart = []; }
  const lookup = i => (i.type === 'plan' ? plansById[i.id] : productsById[i.id]);
  cart = cart.filter(i => i && lookup(i) && i.qty > 0);
  const saveCart = () => { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) { /* storage full or blocked */ } };
  const cartCount = () => cart.reduce((s, i) => s + i.qty, 0);
  const cartTotal = () => cart.reduce((s, i) => s + lookup(i).price * i.qty, 0);

  const cartList = $('[data-cart-list]');
  const cartFoot = $('[data-cart-foot]');
  function renderCart() {
    const n = cartCount();
    $$('[data-cart-count]').forEach(el => { el.textContent = n; el.classList.toggle('has', n > 0); });
    $$('.hdr__cart').forEach(b => b.setAttribute('aria-label', `Open cart, ${n} item${n === 1 ? '' : 's'}`));
    $('[data-cart-total]').textContent = aed(cartTotal());
    cartFoot.hidden = n === 0;
    if (!n) {
      cartList.innerHTML = `<div class="empty">${icon('cart', 54)}<b>Your cart is empty</b>Pick a membership plan or a product to get started.<br>
        <a class="btn btn--sm" href="#plans">Browse plans</a></div>`;
      return;
    }
    cartList.innerHTML = cart.map(i => {
      const it = lookup(i);
      const art = i.type === 'plan'
        ? `<span class="ci__art ci__art--plan">${icon('dumbbell', 30).replace('width="30" height="30"', 'width="34" height="17" viewBox="0 0 48 24"')}</span>`
        : `<span class="ci__art">${productArt(it)}</span>`;
      const sub = i.type === 'plan' ? `Membership, ${esc(it.duration)}` : esc([i.variant, it.size].filter(Boolean).join(', '));
      return `<div class="ci" data-key="${esc(i.key)}">
        ${art}
        <div><p class="ci__name">${esc(it.name)}</p><p class="ci__sub">${sub}</p></div>
        <div class="ci__right">
          <span class="ci__price">${aed(it.price * i.qty)}</span>
          <span class="qty">
            <button type="button" data-qty="-1" aria-label="Remove one ${esc(it.name)}">${icon('minus')}</button>
            <span aria-live="polite">${i.qty}</span>
            <button type="button" data-qty="1" aria-label="Add one more ${esc(it.name)}">${icon('plus')}</button>
          </span>
          <button type="button" class="ci__rm" data-remove>Remove</button>
        </div>
      </div>`;
    }).join('');
  }
  function addToCart(type, id, variant = '') {
    const key = [type, id, variant].join('|');
    const ex = cart.find(i => i.key === key);
    if (ex) ex.qty += 1; else cart.push({ key, type, id, variant, qty: 1 });
    saveCart();
    renderCart();
  }
  cartList.addEventListener('click', e => {
    const row = e.target.closest('.ci');
    if (!row) return;
    const item = cart.find(i => i.key === row.dataset.key);
    if (!item) return;
    const q = e.target.closest('[data-qty]');
    if (q) item.qty += +q.dataset.qty;
    if (e.target.closest('[data-remove]')) item.qty = 0;
    if (item.qty <= 0) {
      const finish = () => { cart = cart.filter(i => i !== item); saveCart(); renderCart(); };
      if (motion) gsap.to(row, { height: 0, opacity: 0, paddingBlock: 0, duration: .35, ease: 'power2.in', onComplete: finish });
      else finish();
      return;
    }
    saveCart();
    renderCart();
    const again = $(`.ci[data-key="${CSS.escape(item.key)}"] [data-qty="${q ? q.dataset.qty : 1}"]`, cartList);
    again && again.focus();
  });
  $('[data-checkout]').addEventListener('click', () => {
    if (!cart.length) return;
    const lines = cart.map(i => {
      const it = lookup(i);
      const detail = i.type === 'plan' ? ` (${it.duration})` : i.variant ? ` (${i.variant})` : '';
      return `• ${it.name}${detail} × ${i.qty} = AED ${fmt(it.price * i.qty)}`;
    });
    const text = `Hello VIP Gym, I would like to order:\n${lines.join('\n')}\n\nTotal: AED ${fmt(cartTotal())} (incl. 5% VAT)`;
    window.open(wa(text), '_blank', 'noopener');
  });

  // flying dot from the add button to the cart
  function flyToCart(fromEl) {
    if (!motion || !fromEl) return;
    hdr.classList.remove('is-hidden');
    const targets = $$('.hdr__cart, .mbar [data-open-cart]').filter(t => t.offsetParent !== null && t.getBoundingClientRect().width);
    const visibleTarget = targets.find(t => { const r = t.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }) || targets[0];
    if (!visibleTarget) return;
    const a = fromEl.getBoundingClientRect(), b = visibleTarget.getBoundingClientRect();
    const dot = document.createElement('span');
    dot.className = 'fly';
    dot.innerHTML = icon('cart', 22);
    dot.style.left = (a.left + a.width / 2 - 23) + 'px';
    dot.style.top = (a.top + a.height / 2 - 23) + 'px';
    document.body.appendChild(dot);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    gsap.timeline({ onComplete: () => { dot.remove(); bumpCount(); } })
      .fromTo(dot, { scale: 0 }, { scale: 1, duration: .25, ease: 'back.out(3)' })
      .to(dot, { x: dx, duration: .75, ease: 'power1.inOut' }, '>-0.05')
      .to(dot, { y: dy, duration: .75, ease: 'back.in(1.6)' }, '<')
      .to(dot, { scale: .35, opacity: .6, duration: .3 }, '>-0.3');
  }
  function bumpCount() {
    if (!motion) return;
    $$('[data-cart-count]').forEach(el => gsap.fromTo(el, { scale: 1.8 }, { scale: 1, duration: .7, ease: 'elastic.out(1, .4)', clearProps: 'transform' }));
    gsap.fromTo('.hdr__cart svg', { rotate: -14 }, { rotate: 0, duration: .8, ease: 'elastic.out(1, .35)' });
  }

  document.addEventListener('click', e => {
    const planBtn = e.target.closest('[data-add-plan]');
    if (planBtn) {
      const p = plansById[planBtn.dataset.addPlan];
      if (!p) return;
      addToCart('plan', p.id);
      flyToCart(planBtn);
      if (!motion) bumpCount();
      toast(`${p.name} added to your cart`, 'View cart', openCart);
      return;
    }
    const prodBtn = e.target.closest('[data-add-product]');
    if (prodBtn) {
      const p = productsById[prodBtn.dataset.addProduct];
      if (!p) return;
      const sel = $('[data-opt]', prodBtn.closest('.prod'));
      const variant = sel ? sel.value : '';
      addToCart('product', p.id, variant);
      flyToCart(prodBtn);
      prodBtn.classList.add('is-done');
      prodBtn.innerHTML = `${icon('check')}Added`;
      setTimeout(() => { prodBtn.classList.remove('is-done'); prodBtn.innerHTML = `${icon('plus')}Add`; }, 1600);
      toast(`${p.name}${variant ? ` (${variant})` : ''} added to your cart`, 'View cart', openCart);
      return;
    }
    if (e.target.closest('[data-open-cart]')) openCart();
  });

  /* ==========================================================================
     Toast
     ========================================================================== */
  const toastEl = $('.toast');
  let toastTimer;
  function toast(msg, actionLabel, action) {
    toastEl.innerHTML = `<span>${esc(msg)}</span>${actionLabel ? `<button type="button">${esc(actionLabel)}</button>` : ''}`;
    if (actionLabel) $('button', toastEl).addEventListener('click', () => { toastEl.classList.remove('is-on'); action(); });
    requestAnimationFrame(() => toastEl.classList.add('is-on'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), 3400);
  }

  /* ==========================================================================
     Overlays: cart drawer, coach modal, lightbox
     ========================================================================== */
  const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';
  function openOverlay(el) {
    if (openEl === el) return;
    if (openEl) closeOverlay(openEl, true);
    lastFocus = document.activeElement;
    el.hidden = false;
    openEl = el;
    root.classList.add('is-locked');
    lenis && lenis.stop();
    if (motion) {
      const scrim = $('.drawer__scrim, .modal__scrim', el);
      if (scrim) gsap.fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: .4 });
      if (el.classList.contains('drawer')) {
        gsap.fromTo($('.drawer__panel', el), { xPercent: 100 }, { xPercent: 0, duration: .7, ease: 'expo.out' });
        gsap.from($$('.ci, .empty', el), { x: 40, opacity: 0, duration: .6, stagger: .05, ease: 'expo.out', delay: .15 });
      } else if (el.classList.contains('modal')) {
        gsap.fromTo($('.modal__panel', el), { y: 60, opacity: 0, scale: .97 }, { y: 0, opacity: 1, scale: 1, duration: .7, ease: 'expo.out' });
        gsap.from($$('.cm__body > *', el), { y: 24, opacity: 0, duration: .7, stagger: .05, ease: 'expo.out', delay: .15 });
        gsap.fromTo($('.cm__poster img', el), { scale: 1.15 }, { scale: 1, duration: 1.2, ease: 'expo.out' });
      } else {
        gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: .35 });
      }
    }
    const first = $('[data-close]:not(.drawer__scrim):not(.modal__scrim)', el) || $(FOCUSABLE, el);
    first && first.focus({ preventScroll: true });
  }
  function closeOverlay(el, instant) {
    const done = () => {
      el.hidden = true;
      if (openEl === el) openEl = null;
      if (!openEl && !menuOpen) { root.classList.remove('is-locked'); lenis && lenis.start(); }
      if (!instant && lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
    };
    if (motion && !instant) {
      const tl = gsap.timeline({ onComplete: done });
      const scrim = $('.drawer__scrim, .modal__scrim', el);
      if (el.classList.contains('drawer')) tl.to($('.drawer__panel', el), { xPercent: 100, duration: .45, ease: 'expo.in' });
      else if (el.classList.contains('modal')) tl.to($('.modal__panel', el), { y: 40, opacity: 0, duration: .3, ease: 'power2.in' });
      else tl.to(el, { opacity: 0, duration: .25 });
      if (scrim) tl.to(scrim, { opacity: 0, duration: .3 }, 0);
    } else done();
  }
  $$('.drawer, .modal, .lb').forEach(el => el.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeOverlay(el); }));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (openEl) closeOverlay(openEl);
      else if (menuOpen) { toggleMenu(false); burger.focus(); }
    }
    const trap = openEl || (menuOpen ? menu : null);
    if (e.key === 'Tab' && trap) {
      const f = $$(FOCUSABLE, trap).filter(x => x.offsetParent !== null || x === document.activeElement);
      if (menuOpen && !openEl) f.unshift(burger);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    if (openEl === lb && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) stepLb(e.key === 'ArrowRight' ? 1 : -1);
  });

  const cartDrawer = $('#cart');
  function openCart() { toastEl.classList.remove('is-on'); renderCart(); openOverlay(cartDrawer); }

  /* ==========================================================================
     Coaches
     ========================================================================== */
  const coachGrid = $('[data-coach-grid]');
  coachGrid.innerHTML = D.coaches.map(c => `
    <button class="coach" type="button" data-coach="${c.id}" aria-haspopup="dialog">
      <img src="${esc(c.img)}" alt="" width="560" height="784" loading="lazy">
      <span class="coach__info">
        <span class="coach__name">${esc(c.name)}</span>
        <span class="coach__role">${esc(c.role)}</span>
        <span class="coach__skills">${c.skills.map(s => `<span>${esc(s)}</span>`).join('')}</span>
        <span class="coach__more">View profile ${icon('arrow', 16)}</span>
      </span>
    </button>`).join('');
  const coachModal = $('#coach-modal');
  coachGrid.addEventListener('click', e => {
    const b = e.target.closest('[data-coach]');
    if (!b) return;
    const c = D.coaches.find(x => x.id === b.dataset.coach);
    $('[data-coach-content]', coachModal).innerHTML = `
      <div class="cm">
        <div class="cm__poster"><img src="${esc(c.poster)}" alt="Coach ${esc(c.name)}, ${esc(c.role)}"></div>
        <div class="cm__body">
          <p class="cm__role">${esc(c.role)}</p>
          <h2 class="cm__name" id="coach-modal-h">Coach ${esc(c.name)}</h2>
          <p class="cm__bio">${esc(c.bio)}</p>
          <ul class="cm__skills" aria-label="Specialisations">${c.skills.map(s => `<li>${icon('check')}${esc(s)}</li>`).join('')}</ul>
          <div class="cm__act">
            <a class="btn" href="${wa(`Hello VIP Gym, I would like to enquire about personal training with Coach ${c.name}.`)}" target="_blank" rel="noopener">${icon('wa')}Book with ${esc(c.name)}</a>
            <button type="button" class="plan__buy linkbtn" data-goto-pt>See training packages</button>
          </div>
        </div>
      </div>`;
    openOverlay(coachModal);
  });
  coachModal.addEventListener('click', e => {
    if (!e.target.closest('[data-goto-pt]')) return;
    closeOverlay(coachModal, true);
    setTimeout(() => goToPlans('pt'), 50);
  });
  $$('[data-rail]').forEach(b => b.addEventListener('click', () => {
    const card = $('.coach', coachGrid);
    coachGrid.scrollBy({ left: (card.offsetWidth + 14) * (b.dataset.rail === 'next' ? 1 : -1), behavior: reduce ? 'auto' : 'smooth' });
  }));

  /* ==========================================================================
     Disciplines accordion
     ========================================================================== */
  const discItems = $$('.disc__item');
  discItems.forEach(it => {
    const v = document.createElement('span');
    v.className = 'disc__v';
    v.setAttribute('aria-hidden', 'true');
    v.textContent = $('h3', it).textContent;
    it.appendChild(v);
    it.setAttribute('role', 'button');
    it.setAttribute('aria-expanded', it.classList.contains('is-open'));
    const open = () => {
      if (it.classList.contains('is-open')) return;
      discItems.forEach(o => { const on = o === it; o.classList.toggle('is-open', on); o.setAttribute('aria-expanded', on); });
      setTimeout(refresh, 800);
    };
    it.addEventListener('click', open);
    it.addEventListener('focus', open);
    it.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    if (finePointer) it.addEventListener('mouseenter', open);
  });

  /* ==========================================================================
     Offer posters: pointer tilt
     ========================================================================== */
  if (finePointer && !reduce) {
    $$('[data-tilt]').forEach(el => {
      const img = $('img', el);
      el.addEventListener('pointermove', e => {
        const r = img.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        img.style.transform = `rotateY(${x * 12}deg) rotateX(${-y * 10}deg) translateZ(20px)`;
      });
      el.addEventListener('pointerleave', () => { img.style.transform = ''; });
    });
  }

  /* ==========================================================================
     Reviews
     ========================================================================== */
  const track = $('[data-review-track]');
  track.innerHTML = D.reviews.map(r => `
    <article class="rcard">
      <span class="proof__stars" role="img" aria-label="${r.stars} out of 5 stars">${Array.from({ length: 5 }, (_, i) => `<svg class="${i < r.stars ? '' : 'off'}"><use href="#i-star"/></svg>`).join('')}</span>
      <blockquote><p>${esc(r.text)}</p></blockquote>
      <footer><span class="rcard__av" aria-hidden="true">${esc(r.name.trim()[0])}</span><span class="rcard__who">${esc(r.name)}<small>Google review</small></span></footer>
    </article>`).join('');
  const rvBar = $('.rv__bar i');
  const rvStep = () => { const c = $('.rcard', track); return c ? c.offsetWidth + 16 : 300; };
  const rvUpdate = () => {
    const max = track.scrollWidth - track.clientWidth;
    const p = max > 0 ? track.scrollLeft / max : 1;
    rvBar.style.transform = `scaleX(${Math.max(.12, Math.min(1, (track.clientWidth / track.scrollWidth) + p * (1 - track.clientWidth / track.scrollWidth)))})`;
  };
  track.addEventListener('scroll', () => requestAnimationFrame(rvUpdate), { passive: true });
  rvUpdate();
  const rvGo = dir => {
    const max = track.scrollWidth - track.clientWidth;
    if (dir > 0 && track.scrollLeft >= max - 4) track.scrollTo({ left: 0 });
    else if (dir < 0 && track.scrollLeft <= 4) track.scrollTo({ left: max });
    else track.scrollBy({ left: rvStep() * dir });
  };
  $$('[data-rv]').forEach(b => b.addEventListener('click', () => rvGo(b.dataset.rv === 'next' ? 1 : -1)));
  if (!reduce) {
    let rvTimer, rvHover = false, rvVisible = false;
    const rvAuto = () => { clearInterval(rvTimer); if (rvVisible && !rvHover) rvTimer = setInterval(() => rvGo(1), 6500); };
    ['pointerenter', 'focusin'].forEach(ev => track.parentElement.addEventListener(ev, () => { rvHover = true; rvAuto(); }));
    ['pointerleave', 'focusout'].forEach(ev => track.parentElement.addEventListener(ev, () => { rvHover = false; rvAuto(); }));
    new IntersectionObserver(([en]) => { rvVisible = en.isIntersecting; rvAuto(); }, { threshold: .4 }).observe(track);
  }

  // drag the reviews with a mouse
  if (finePointer) {
    let drag = null;
    track.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, left: track.scrollLeft };
      track.classList.add('is-drag');
      root.classList.add('cur-down');
    });
    addEventListener('pointermove', e => { if (drag) track.scrollLeft = drag.left - (e.clientX - drag.x); });
    addEventListener('pointerup', () => {
      if (!drag) return;
      drag = null;
      track.classList.remove('is-drag');
      root.classList.remove('cur-down');
    });
  }

  /* ==========================================================================
     Gallery + lightbox
     ========================================================================== */
  const gal = $('[data-gallery]');
  gal.innerHTML = D.gallery.map((g, i) => `<button class="gal__item" type="button" data-gal="${i}" aria-label="Open photo: ${esc(g.alt)}"><img src="${esc(g.src)}" alt="" loading="lazy"></button>`).join('');
  const lb = $('#lightbox');
  const lbImg = $('.lb__fig img', lb), lbCap = $('.lb__fig figcaption', lb);
  let lbList = [], lbIdx = 0;
  function setLb(dir = 0) {
    const it = lbList[lbIdx];
    lbImg.src = it.src; lbImg.alt = it.alt; lbCap.textContent = it.alt;
    if (motion && dir) gsap.fromTo(lbImg, { x: 60 * dir, opacity: 0 }, { x: 0, opacity: 1, duration: .5, ease: 'expo.out' });
  }
  function stepLb(d) { if (lbList.length < 2) return; lbIdx = (lbIdx + d + lbList.length) % lbList.length; setLb(d); }
  function openLb(list, i) { lbList = list; lbIdx = i; lb.classList.toggle('is-single', list.length < 2); setLb(); openOverlay(lb); }
  gal.addEventListener('click', e => { const b = e.target.closest('[data-gal]'); if (b) openLb(D.gallery, +b.dataset.gal); });
  $$('[data-lightbox-single]').forEach(b => b.addEventListener('click', () =>
    openLb([{ src: b.dataset.lightboxSingle, alt: 'Dubai Municipality health and safety rating certificate: grade A for V.I.P Gym, 18 November 2025' }], 0)));
  $$('[data-lb]', lb).forEach(b => b.addEventListener('click', () => stepLb(b.dataset.lb === 'next' ? 1 : -1)));
  lb.addEventListener('click', e => { if (e.target === lb) closeOverlay(lb); });
  let sx = null;
  lb.addEventListener('pointerdown', e => { sx = e.clientX; });
  lb.addEventListener('pointerup', e => { if (sx !== null && Math.abs(e.clientX - sx) > 50) stepLb(e.clientX < sx ? 1 : -1); sx = null; });

  /* ==========================================================================
     Forms (free pass → WhatsApp, enquiry → email)
     ========================================================================== */
  function validate(form, rules) {
    let firstBad = null;
    Object.entries(rules).forEach(([name, test]) => {
      const input = form.elements[name];
      const field = input.closest('.field');
      const err = $('.field__err', field);
      const ok = test(input.value.trim());
      field.classList.toggle('is-bad', !ok);
      input.setAttribute('aria-invalid', !ok);
      if (err) {
        err.id = err.id || `${input.id}-err`;
        err.hidden = ok;
        if (!ok) input.setAttribute('aria-describedby', err.id); else input.removeAttribute('aria-describedby');
      }
      if (!ok && !firstBad) firstBad = input;
    });
    if (firstBad) { firstBad.focus(); if (motion) gsap.fromTo(firstBad.closest('.field'), { x: -8 }, { x: 0, duration: .5, ease: 'elastic.out(1, .3)' }); }
    return !firstBad;
  }
  const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  $$('.form input').forEach(i => i.addEventListener('input', () => {
    const f = i.closest('.field');
    if (f.classList.contains('is-bad')) { f.classList.remove('is-bad'); i.removeAttribute('aria-invalid'); const er = $('.field__err', f); if (er) er.hidden = true; }
  }));

  const passForm = $('[data-pass-form]');
  passForm.addEventListener('submit', e => {
    e.preventDefault();
    const ok = validate(passForm, {
      name: v => v.length > 1,
      phone: v => v.replace(/\D/g, '').length >= 9,
      email: v => !v || isEmail(v)
    });
    if (!ok) return;
    const f = passForm.elements;
    const text = `Hello VIP Gym, I would like to claim my free 1-day VIP pass.\nName: ${f.name.value.trim()}\nPhone: ${f.phone.value.trim()}${f.email.value.trim() ? `\nEmail: ${f.email.value.trim()}` : ''}\nGoal: ${f.goal.value}`;
    window.open(wa(text), '_blank', 'noopener');
    toast('Opening WhatsApp. Send the message to confirm your pass.');
  });

  const enqForm = $('[data-enquiry-form]');
  enqForm.addEventListener('submit', e => {
    e.preventDefault();
    if (!validate(enqForm, { name: v => v.length > 1, email: isEmail })) return;
    const f = enqForm.elements;
    const body = `Name: ${f.name.value.trim()}\nEmail: ${f.email.value.trim()}\n\n${f.message.value.trim()}`;
    location.href = `mailto:${D.site.email}?subject=${encodeURIComponent('Enquiry: ' + f.subject.value)}&body=${encodeURIComponent(body)}`;
    toast('Opening your email app with the enquiry filled in.');
  });

  /* ==========================================================================
     Lazy map, year
     ========================================================================== */
  const mapFrame = $('.visit__map iframe');
  new IntersectionObserver(([en], obs) => {
    if (en.isIntersecting) { mapFrame.src = mapFrame.dataset.src; obs.disconnect(); }
  }, { rootMargin: '600px' }).observe(mapFrame);
  $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

  renderCart();
  addEventListener('resize', () => { $$('.filters, .chips').forEach(moveIndicator); rvUpdate(); });
  if (document.fonts) document.fonts.ready.then(() => { $$('.filters, .chips').forEach(moveIndicator); refresh(); });
  addEventListener('load', refresh);

  /* ==========================================================================
     MOTION (GSAP + ScrollTrigger)
     ========================================================================== */
  if (!motion) return;

  const introDelay = root.classList.contains('intro-on') ? 1.4 : 0.1;

  /* Hero: LED strip switches on, headline builds letter by letter */
  const h1 = $('.hero__title');
  h1.setAttribute('aria-label', h1.textContent.replace(/\s+/g, ' ').trim());
  $$('.hero__title .ln').forEach(ln => {
    ln.setAttribute('aria-hidden', 'true');
    const span = ln.firstElementChild;
    span.innerHTML = span.textContent.split('').map(ch => (ch === ' ' ? ' ' : `<span class="ch">${esc(ch)}</span>`)).join('');
  });
  gsap.timeline({ delay: introDelay, defaults: { ease: 'expo.out' } })
    .from('.hero__led', { scaleX: 0, duration: 1.7, ease: 'power3.inOut' }, 0)
    .from('.hdr__in > *', { y: -24, opacity: 0, duration: .9, stagger: .07 }, .1)
    .from('.hero__open', { y: 24, opacity: 0, duration: 1 }, .2)
    .from('.hero__title .ch', { yPercent: 118, rotateX: -95, opacity: 0, duration: 1.2, stagger: .024 }, .3)
    .from('.hero__copy, .hero__cta', { y: 30, opacity: 0, duration: 1.1, stagger: .1 }, 1)
    .from('.hero__foot > *', { y: 18, opacity: 0, duration: .9, stagger: .07 }, 1.15);

  // letters lift slightly toward the cursor
  if (finePointer) {
    const chars = $$('.hero__title .ch');
    let lastMove = 0;
    $('.hero__title').addEventListener('pointermove', e => {
      const now = performance.now();
      if (now - lastMove < 30) return;
      lastMove = now;
      chars.forEach(ch => {
        const r = ch.getBoundingClientRect();
        const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
        const f = Math.max(0, 1 - d / 160);
        gsap.to(ch, { y: -f * 18, color: f > .55 ? '#e3192f' : '#f3f3ef', duration: .45, ease: 'power3.out', overwrite: 'auto' });
      });
    });
    $('.hero__title').addEventListener('pointerleave', () => gsap.to(chars, { y: 0, color: '#f3f3ef', duration: .9, ease: 'elastic.out(1, .4)', stagger: .008, overwrite: 'auto' }));
  }

  gsap.to('.hero__body', { y: -110, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: '30% top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__foot', { opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: '55% top', end: '90% top', scrub: true } });

  /* Marquee: loops, speeds up and skews with scroll velocity */
  const mq = $('.marquee');
  mq.classList.add('is-driven');
  const loop = gsap.to('.marquee__track', { xPercent: -50, duration: 38, ease: 'none', repeat: -1 });
  loop.totalTime(38 * 40);
  const skewSet = gsap.quickTo('.marquee__set', 'skewX', { duration: .5, ease: 'power3' });
  ScrollTrigger.create({
    trigger: mq, start: 'top bottom', end: 'bottom top',
    onUpdate(self) {
      const v = self.getVelocity();
      const dir = self.direction < 0 ? -1 : 1;
      const boost = gsap.utils.clamp(1, 7, Math.abs(v) / 220);
      gsap.to(loop, {
        timeScale: boost * dir, duration: .2, overwrite: true,
        onComplete: () => gsap.to(loop, { timeScale: dir, duration: 1.4, ease: 'power2.out', overwrite: true })
      });
      skewSet(gsap.utils.clamp(-10, 10, -v / 260));
    },
    onLeave: () => skewSet(0), onLeaveBack: () => skewSet(0)
  });
  ScrollTrigger.addEventListener('scrollEnd', () => skewSet(0));

  /* Headings: word-by-word mask reveal */
  function splitWords(el) {
    const walk = node => {
      Array.from(node.childNodes).forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w';
            const i = document.createElement('span'); i.textContent = part;
            w.appendChild(i); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(el);
  }
  $$('[data-split]').forEach(el => {
    splitWords(el);
    gsap.from($$('.w > span', el), {
      yPercent: 108, rotate: 4, duration: 1.15, ease: 'expo.out', stagger: .055,
      scrollTrigger: { trigger: el, start: 'top 86%' }
    });
  });

  /* Body copy and small blocks */
  const reveal = (targets, vars = {}) => {
    const els = gsap.utils.toArray(targets);
    if (!els.length) return;
    gsap.set(els, { y: vars.y ?? 36, opacity: 0 });
    ScrollTrigger.batch(els, {
      start: 'top 90%', once: true,
      onEnter: batch => gsap.to(batch, { y: 0, opacity: 1, duration: 1.1, ease: 'expo.out', stagger: .08, overwrite: true })
    });
  };
  reveal('[data-reveal]');
  $$('[data-reveal-group]').forEach(g => reveal(g.children, { y: 28 }));

  /* Images: wipe up from a clip mask, image settles from zoom */
  $$('[data-clip]').forEach(el => {
    const img = $('img', el);
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 85%' } });
    tl.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut' });
    if (img) tl.fromTo(img, { scale: 1.4 }, { scale: 1, duration: 2, ease: 'expo.out' }, .2);
  });
  $$('[data-speed]').forEach(el => gsap.to(el, {
    yPercent: +el.dataset.speed, ease: 'none',
    scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true }
  }));

  /* Disciplines: panels wipe in one after another */
  gsap.fromTo('.disc__item', { clipPath: 'inset(100% 0% 0% 0%)' }, {
    clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'expo.inOut', stagger: .09,
    scrollTrigger: { trigger: '.disc__rail', start: 'top 82%' }
  });

  /* Offers: posters deal in like cards */
  gsap.from('.offer', {
    y: 120, opacity: 0, rotate: i => [-7, 2, 7][i % 3], duration: 1.3, ease: 'expo.out', stagger: .12, clearProps: 'transform',
    scrollTrigger: { trigger: '.offers__grid', start: 'top 85%' }
  });

  /* Plans: cards stack in once the grid arrives */
  gsap.from('.plans__grid .plan', {
    y: 60, opacity: 0, duration: 1, ease: 'expo.out', stagger: { each: .04, from: 'start' },
    scrollTrigger: { trigger: '.plans__grid', start: 'top 85%' }
  });
  gsap.from('.filters, .view-toggle', { y: 20, opacity: 0, duration: .9, ease: 'expo.out', scrollTrigger: { trigger: '.filters', start: 'top 92%' } });

  /* Shop: products pop onto the shelf */
  gsap.from('.prod', {
    y: 50, opacity: 0, duration: 1, ease: 'expo.out', stagger: .05,
    scrollTrigger: { trigger: '.shop__grid', start: 'top 85%' }
  });
  gsap.from('.prod__art svg', {
    y: 30, rotate: -8, scale: .8, duration: 1.2, ease: 'back.out(1.6)', stagger: .05, clearProps: 'transform',
    scrollTrigger: { trigger: '.shop__grid', start: 'top 80%' }
  });

  /* Coaches */
  gsap.from('.coach', {
    y: 90, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: .08,
    scrollTrigger: { trigger: '.coaches__rail', start: 'top 85%' }
  });

  /* Beginner workout: the progress line fills as you read the steps */
  gsap.to('.steps__line i', {
    scaleY: 1, ease: 'none',
    scrollTrigger: { trigger: '.steps', start: 'top 60%', end: 'bottom 60%', scrub: .4 }
  });
  $$('.step').forEach(step => ScrollTrigger.create({
    trigger: step, start: 'top 62%',
    onEnter: () => step.classList.add('is-active'),
    onLeaveBack: () => step.classList.remove('is-active')
  }));

  /* Motto: outline text fills with red as it crosses the screen */
  $$('.motto__ln').forEach((ln, i) => {
    gsap.fromTo($('.motto__fill', ln), { clipPath: 'inset(0% 100% 0% 0%)' }, {
      clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
      scrollTrigger: { trigger: ln, start: 'top 88%', end: 'top 38%', scrub: .5 }
    });
    gsap.fromTo(ln, { xPercent: i ? 6 : -6 }, {
      xPercent: i ? -3 : 3, ease: 'none',
      scrollTrigger: { trigger: '.motto', start: 'top bottom', end: 'bottom top', scrub: true }
    });
  });

  /* Numbers count up */
  $$('[data-count]').forEach(el => {
    const end = +el.dataset.count, from = +(el.dataset.from || 0), o = { v: from };
    el.textContent = from;
    gsap.to(o, {
      v: end, duration: 2.2, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 92%', once: true },
      onUpdate: () => { el.textContent = Math.round(o.v); }
    });
  });

  /* Reviews slide in from the right */
  gsap.from('.rcard', {
    x: 120, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: .1,
    scrollTrigger: { trigger: '.rv', start: 'top 85%' }
  });

  /* Gallery tiles wipe open in a cascade */
  gsap.fromTo('.gal__item', { clipPath: 'inset(0% 0% 100% 0%)' }, {
    clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'expo.inOut', stagger: .08,
    scrollTrigger: { trigger: '.gal', start: 'top 82%' }
  });

  /* Free pass form lifts in */
  gsap.from('.pass__form', {
    y: 100, rotate: 2.5, opacity: 0, duration: 1.3, ease: 'expo.out',
    scrollTrigger: { trigger: '.pass', start: 'top 75%' }
  });
  gsap.from('.pass__quote', { x: -40, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.pass__quote', start: 'top 90%' } });

  /* Footer: giant OPEN 24/7 rises out of the floor */
  gsap.from('.ftr__mega span', {
    yPercent: 70, opacity: 0, duration: 1.5, ease: 'expo.out', stagger: .12,
    scrollTrigger: { trigger: '.ftr__mega', start: 'top 98%' }
  });

  /* WhatsApp button arrives after the hero */
  gsap.from('.wa-float', { scale: 0, rotate: -90, duration: .9, ease: 'back.out(2)', delay: introDelay + 1.4, clearProps: 'transform' });

  /* ==========================================================================
     Custom cursor: follows with lag, grows on links, shows "View"/"Drag",
     tracks page progress around its ring and stretches with scroll speed
     ========================================================================== */
  if (finePointer) {
    const ring = $('.cursor__ring'), dot = $('.cursor__dot');
    const stretch = $('.cursor__stretch'), label = $('.cursor__label'), prog = $('.cursor__prog');
    const LABELS = { view: 'View', drag: 'Drag' };
    root.classList.add('has-cursor');
    gsap.set([ring, dot], { x: innerWidth / 2, y: innerHeight / 2 });
    const rx = gsap.quickTo(ring, 'x', { duration: .55, ease: 'power3' });
    const ry = gsap.quickTo(ring, 'y', { duration: .55, ease: 'power3' });
    const dx = gsap.quickTo(dot, 'x', { duration: .1, ease: 'power2' });
    const dy = gsap.quickTo(dot, 'y', { duration: .1, ease: 'power2' });
    const sY = gsap.quickTo(stretch, 'scaleY', { duration: .4, ease: 'power3' });
    const sX = gsap.quickTo(stretch, 'scaleX', { duration: .4, ease: 'power3' });
    let state = '', px = -100, py = -100, scrolling = false;

    const stateFor = t => {
      if (!t || !t.closest) return '';
      if (t.closest('input, textarea, select, iframe')) return 'hide';
      if (t.closest('.gal__item, .coach, .cert__img')) return 'view';
      if (t.closest('.rv')) return 'drag';
      if (t.closest('a, button, [role="button"], label, summary')) return 'link';
      return '';
    };
    const setState = st => {
      if (st === state) return;
      if (state) root.classList.remove('cur-' + state);
      state = st;
      if (st) root.classList.add('cur-' + st);
      if (LABELS[st]) label.textContent = LABELS[st];
      else if (!scrolling) label.textContent = '';
    };
    const refreshState = t => {
      setState(stateFor(t));
      root.classList.toggle('cur-light', !!(t && t.closest && t.closest('.plans')));
    };

    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      if (!root.classList.contains('cur-on')) { root.classList.add('cur-on'); gsap.set([ring, dot], { x: e.clientX, y: e.clientY }); }
      px = e.clientX; py = e.clientY;
      rx(px); ry(py); dx(px); dy(py);
      refreshState(e.target);
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => root.classList.remove('cur-on'));
    addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') root.classList.add('cur-down'); });
    addEventListener('pointerup', () => root.classList.remove('cur-down'));

    // scroll: progress ring, speed stretch and a live percentage
    let lastSY = scrollY, lastST = performance.now(), idle;
    const onCursorScroll = () => {
      const now = performance.now(), y = scrollY;
      const v = (y - lastSY) / Math.max(8, now - lastST);
      lastSY = y; lastST = now;
      const max = document.documentElement.scrollHeight - innerHeight;
      const p = max > 0 ? Math.min(1, y / max) : 0;
      prog.style.strokeDashoffset = 100 - p * 100;
      const k = Math.min(Math.abs(v) * .28, .55);
      sY(1 + k); sX(1 - k * .35);
      scrolling = true;
      if (!LABELS[state]) { label.textContent = Math.round(p * 100) + '%'; root.classList.add('cur-scroll'); }
      clearTimeout(idle);
      idle = setTimeout(() => {
        scrolling = false;
        sY(1); sX(1);
        root.classList.remove('cur-scroll');
        if (!LABELS[state]) label.textContent = '';
        if (px > 0) refreshState(document.elementFromPoint(px, py));
      }, 160);
    };
    addEventListener('scroll', onCursorScroll, { passive: true });
    onCursorScroll();

    /* Magnetic buttons: pulled toward the cursor, spring back on leave */
    const magnet = (el, kx, ky) => {
      el.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        const r = el.getBoundingClientRect();
        gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * kx, y: (e.clientY - r.top - r.height / 2) * ky, duration: .4, ease: 'power3.out', overwrite: 'auto' });
      });
      el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1, .35)', overwrite: 'auto' }));
    };
    $$('.btn, .iconbtn, .hdr__cart, .rv__nav button, .rail-nav button, .ftr__social a, .hero__scroll, .view-toggle button').forEach(el => magnet(el, .3, .4));
    // plan and product buttons can be re-rendered, so attach on first hover
    document.addEventListener('pointerover', e => {
      const el = e.target.closest && e.target.closest('.addbtn, .ptable .btn');
      if (!el || el.dataset.mag) return;
      el.dataset.mag = '1';
      magnet(el, .25, .35);
    });
  }

  // if the page loaded with a #hash, go there once layout has settled
  if (location.hash.length > 1) {
    const t = document.getElementById(location.hash.slice(1));
    if (t) addEventListener('load', () => setTimeout(() => scrollToEl(t), 120), { once: true });
  }
})();
