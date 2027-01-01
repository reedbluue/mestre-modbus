/* Trilha da história. Nada aqui pode travar a narrativa: toda falha é engolida. */
window.StoryMusic = (() => {
  'use strict';

  const SRC = './assets/samba1.mp3';
  // Emenda para quem demorar: de 2:40 volta a um trecho de mesma batida em 0:29,5.
  const LOOP = { start: 29.5, end: 160, fade: 3 };
  // WAV mínimo, usado só para liberar o segundo elemento dentro do gesto (iOS).
  const SILENCE = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==';

  let ctx = null;
  let master = null;
  let els = [];
  let gains = [];
  let cur = 0;
  let level = 0.5;
  let audible = false;
  let switching = null;
  let stopTimer = null;
  let loopTimer = null;

  const ramp = (param, to, secs) => {
    const t = ctx.currentTime;
    const from = param.value;
    param.cancelScheduledValues(t);
    param.setValueAtTime(from, t);
    param.linearRampToValueAtTime(to, t + Math.max(0.02, secs));
  };

  const setMaster = (v, secs) => {
    if (master) ramp(master.gain, v, secs);
    else els.forEach((el) => { try { el.volume = v; } catch {} });
  };
  const setDeck = (i, v, secs) => {
    if (gains[i]) ramp(gains[i].gain, v, secs);
    else if (v === 0) els[i].pause();
  };

  const create = () => {
    els = [new Audio(), new Audio()];
    els.forEach((el) => { el.preload = 'none'; el.setAttribute('playsinline', ''); });
    els[0].src = SRC;
    els[1].src = SILENCE;
    els.forEach((el, i) => el.addEventListener('ended', () => {
      if (i !== cur || el.src.startsWith('data:')) return;
      el.currentTime = LOOP.start;
      if (audible) el.play().catch(() => {});
    }));
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      ctx = new Ctx();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      gains = els.map((el, i) => {
        const g = ctx.createGain();
        g.gain.value = i === 0 ? 1 : 0;
        ctx.createMediaElementSource(el).connect(g);
        g.connect(master);
        return g;
      });
    } catch {
      master = null;
      gains = [];
    }
  };

  const playCurrent = () => {
    if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
    const el = els[cur];
    if (el.paused) el.play().catch(() => {});
  };

  const pauseAll = () => els.forEach((el) => el.pause());

  const checkLoop = () => {
    if (audible && !switching && els[cur].currentTime >= LOOP.end) jump(LOOP.start, LOOP.fade);
  };

  const whenReady = (el) => new Promise((resolve, reject) => {
    if (el.readyState >= 1) { resolve(); return; }
    const done = (ok) => () => { clearTimeout(timer); ok ? resolve() : reject(new Error('audio')); };
    const timer = setTimeout(done(false), 6000);
    el.addEventListener('loadedmetadata', done(true), { once: true });
    el.addEventListener('error', done(false), { once: true });
    el.load();
  });

  /* Vai para outro ponto com fusão cruzada entre os dois elementos. */
  function jump(to, fade = 2.5) {
    if (!els.length) return;
    const from = cur;
    if (!audible) {
      try { els[from].currentTime = to; } catch {}
      return;
    }
    const next = 1 - from;
    const el = els[next];
    const token = {};
    switching = token;
    if (el.src.startsWith('data:')) el.src = SRC;
    whenReady(el)
      .then(() => { el.currentTime = to; setDeck(next, 0, 0); return el.play(); })
      .then(() => {
        // Um salto mais novo pode estar usando este mesmo elemento.
        if (switching !== token) { if (!switching && cur !== next) el.pause(); return; }
        cur = next;
        setDeck(next, 1, fade);
        setDeck(from, 0, fade);
        setTimeout(() => {
          if (cur === next) els[from].pause();
          if (switching === token) switching = null;
          if (!audible) pauseAll();
        }, fade * 1000 + 100);
      })
      .catch(() => {
        if (switching && switching !== token) return;
        switching = null;
        el.pause();
        try { els[from].currentTime = to; } catch {}
      });
  }

  return {
    /* Chamar dentro do gesto do usuário. */
    start() {
      try {
        if (!els.length) {
          create();
          els[1].play().then(() => { if (cur !== 1) els[1].pause(); }).catch(() => {});
          loopTimer = setInterval(checkLoop, 250);
        }
        audible = true;
        playCurrent();
        setMaster(level, 1.2);
      } catch {}
    },
    /* Repetir dentro de gestos: recupera a reprodução se o navegador a tiver bloqueado. */
    nudge() {
      try { if (audible && els.length && (els[cur].paused || (ctx && ctx.state !== 'running'))) playCurrent(); } catch {}
    },
    setLevel(v, secs = 1.6) {
      level = v;
      try { if (audible) setMaster(level, secs); } catch {}
    },
    setAudible(on, { immediate = false } = {}) {
      if (!els.length) return;
      try {
        if (on === audible && !immediate) return;
        audible = on;
        clearTimeout(stopTimer);
        if (on) {
          playCurrent();
          setMaster(level, 0.6);
          return;
        }
        switching = null;
        // A fusão interrompida não pode deixar o elemento atual mudo.
        setDeck(cur, 1, 0.05);
        setDeck(1 - cur, 0, 0.05);
        if (immediate) { setMaster(0, 0); pauseAll(); return; }
        setMaster(0, 0.3);
        stopTimer = setTimeout(pauseAll, 330);
      } catch {}
    },
    jump,
    position: () => (els.length ? els[cur].currentTime : 0),
    debug: () => ({
      audible, level, cur,
      gain: master ? master.gain.value : null,
      ctx: ctx ? ctx.state : null,
      decks: els.map((el) => ({ paused: el.paused, t: el.currentTime })),
    }),
  };
})();
