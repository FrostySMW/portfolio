/* =========================================================
   Portfolio interactions
   ========================================================= */
(() => {
  'use strict';

  const $  = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* -------- Sticky nav state -------- */
  const nav = $('.nav');
  const onScroll = () => {
    if (!nav) return;
    nav.classList.toggle('scrolled', window.scrollY > 24);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* -------- Mobile menu -------- */
  const burger = $('.nav__burger');
  const mobileMenu = $('.mobile-menu');
  if (burger && mobileMenu) {
    const toggle = (open) => {
      mobileMenu.classList.toggle('open', open);
      document.body.style.overflow = open ? 'hidden' : '';
    };
    burger.addEventListener('click', () => toggle(!mobileMenu.classList.contains('open')));
    $$('.mobile-menu a').forEach(a =>
      a.addEventListener('click', () => toggle(false))
    );
  }

  /* -------- Cursor-tracking spotlight on studio cards -------- */
  $$('.studio').forEach(card => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  /* -------- Pause other showcase videos when one starts playing -------- */
  const videos = $$('.showcase__videos video');
  videos.forEach(v => {
    v.addEventListener('play', () => {
      videos.forEach(other => {
        if (other !== v && !other.paused) other.pause();
      });
    });
  });

  /* -------- Scroll reveal -------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });

  $$('.reveal').forEach(el => io.observe(el));

  /* -------- Year in footer -------- */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  /* -------- Live time in hero meta -------- */
  const clock = $('#clock');
  if (clock) {
    const tick = () => {
      const d = new Date();
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      const ss = String(d.getSeconds()).padStart(2, '0');
      clock.textContent = `${hh}:${mm}:${ss}`;
    };
    tick();
    setInterval(tick, 1000);
  }

  /* -------- Subtle parallax for ambient glow -------- */
  let ticking = false;
  window.addEventListener('pointermove', (e) => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const x = (e.clientX / window.innerWidth - 0.5) * 20;
      const y = (e.clientY / window.innerHeight - 0.5) * 20;
      document.documentElement.style.setProperty('--mxg', `${x}px`);
      document.documentElement.style.setProperty('--myg', `${y}px`);
      ticking = false;
    });
  }, { passive: true });

  /* =================================================================
     Live Roblox stats (group members + game visits/playing/favorites)
     -----------------------------------------------------------------
     Uses roproxy.com — a community CORS-friendly mirror of the Roblox
     API. Results are cached in localStorage for 1 hour to be polite
     and to avoid loading delays on repeat visits. Failures fail
     silently — the stat container just hides.
     ================================================================= */
  // Endpoint builder: returns ordered list of proxy URLs to try.
  // Primary: roproxy.com (community CORS mirror).
  // Fallback: corsproxy.io wrapping the official Roblox API.
  const buildEndpoints = (subdomain, path) => [
    `https://${subdomain}.roproxy.com${path}`,
    `https://corsproxy.io/?${encodeURIComponent(`https://${subdomain}.roblox.com${path}`)}`,
  ];
  const PROXY = {
    group: (id)   => buildEndpoints('groups', `/v1/groups/${id}`),
    place: (id)   => buildEndpoints('apis',   `/universes/v1/places/${id}/universe`),
    games: (uId)  => buildEndpoints('games',  `/v1/games?universeIds=${uId}`),
    favs:  (uId)  => buildEndpoints('games',  `/v1/games/${uId}/favorites/count`),
  };
  const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

  const cacheGet = (key) => {
    try {
      const raw = localStorage.getItem(`fp:${key}`);
      if (!raw) return null;
      const { t, v } = JSON.parse(raw);
      if (Date.now() - t > CACHE_TTL_MS) return null;
      return v;
    } catch { return null; }
  };
  const cacheSet = (key, v) => {
    try { localStorage.setItem(`fp:${key}`, JSON.stringify({ t: Date.now(), v })); }
    catch { /* quota or private mode */ }
  };

  const fetchJSON = async (url, ms = 6000) => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    try {
      const r = await fetch(url, { signal: ctrl.signal });
      if (!r.ok) throw new Error(`${r.status}`);
      return await r.json();
    } finally { clearTimeout(timer); }
  };

  // Try a list of URLs in order until one succeeds; throws if all fail.
  const fetchFirst = async (urls, ms = 6000) => {
    let lastErr;
    for (const u of urls) {
      try { return await fetchJSON(u, ms); }
      catch (e) { lastErr = e; }
    }
    throw lastErr || new Error('all endpoints failed');
  };

  const formatNumber = (n) => {
    if (n == null || isNaN(n)) return '—';
    if (n >= 1e9) return (n / 1e9).toFixed(n >= 1e10 ? 0 : 1).replace(/\.0$/, '') + 'B';
    if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M';
    if (n >= 1e3) return (n / 1e3).toFixed(n >= 1e4 ? 0 : 1).replace(/\.0$/, '') + 'K';
    return String(n);
  };

  /* ---- Group member counts ---- */
  const fetchGroupMembers = async (groupId) => {
    const cacheKey = `group:${groupId}`;
    const cached = cacheGet(cacheKey);
    if (cached != null) return cached;
    try {
      const data = await fetchFirst(PROXY.group(groupId));
      const count = data?.memberCount ?? null;
      if (count != null) cacheSet(cacheKey, count);
      return count;
    } catch { return null; }
  };

  /* ---- Game stats ---- */
  const fetchGameStats = async (placeId) => {
    const cacheKey = `game:${placeId}`;
    const cached = cacheGet(cacheKey);
    if (cached) return cached;
    try {
      const u = await fetchFirst(PROXY.place(placeId));
      const universeId = u?.universeId;
      if (!universeId) throw new Error('no universe');

      const g = await fetchFirst(PROXY.games(universeId));
      const game = g?.data?.[0];
      if (!game) throw new Error('no game data');

      let favorites = game.favoritedCount;
      if (favorites == null) {
        try {
          const f = await fetchFirst(PROXY.favs(universeId));
          favorites = f?.favoritesCount ?? null;
        } catch { /* keep null */ }
      }

      const stats = {
        visits:    game.visits ?? null,
        playing:   game.playing ?? 0,
        favorites: favorites ?? null,
      };
      cacheSet(cacheKey, stats);
      return stats;
    } catch { return null; }
  };

  const setStat = (numEl, value, { pink = false } = {}) => {
    if (value == null) {
      numEl.textContent = '—';
      numEl.style.color = 'var(--text-muted)';
    } else {
      numEl.textContent = formatNumber(value);
      if (pink) numEl.classList.add('is-pink');
    }
  };

  /* ---- Hydrate the page ---- */
  $$('.studio[data-group-id]').forEach(async (el) => {
    const groupId = el.dataset.groupId;
    const slot = el.querySelector('[data-stat="members"]');
    if (!slot) return;
    const count = await fetchGroupMembers(groupId);
    if (count == null) {
      slot.classList.add('is-empty');
      return;
    }
    slot.innerHTML = `<span>${formatNumber(count)} members</span>`;
  });

  $$('.work[data-place-id]').forEach(async (el) => {
    const placeId = el.dataset.placeId;
    const slot = el.querySelector('[data-stat="game"]');
    if (!slot) return;
    const stats = await fetchGameStats(placeId);
    if (!stats) { slot.classList.add('is-empty'); return; }

    const nums = slot.querySelectorAll('.stat__num');
    setStat(nums[0], stats.visits,    { pink: true });
    setStat(nums[1], stats.favorites, { pink: true });
    setStat(nums[2], stats.playing,   { pink: stats.playing > 0 });
  });

  $$('.work[data-group-id]').forEach(async (el) => {
    const groupId = el.dataset.groupId;
    const slot = el.querySelector('[data-stat="group"]');
    if (!slot) return;
    const count = await fetchGroupMembers(groupId);
    if (count == null) { slot.classList.add('is-empty'); return; }
    const num = slot.querySelector('.stat__num');
    setStat(num, count, { pink: true });
  });
})();
