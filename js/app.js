(() => {
  'use strict';

  /*
   * Única fonte da configuração da história.
   * durations: um item por passo, em ms; null = avanço manual.
   * tap: 'both' (esquerda volta, resto avança), 'back' (só volta), 'none'.
   * music: volume da trilha (0 a 1). cue: ponto da música, em segundos, buscado uma vez.
   */
  const CHAPTERS = [
    { id: 'chamado',     durations: [9000],                     color: '#0A2E6E', tone: 'dark',  music: 0.50, enter: 'rise' },
    { id: 'alexandre',   durations: [10000],                    color: '#F5EFE2', tone: 'light', music: 0.62, enter: 'wipe' },
    { id: 'estrada',     durations: [15000],                    color: '#084C3E', tone: 'dark',  music: 0.75, enter: 'push' },
    { id: 'professor',   durations: [14000],                    color: '#A9341A', tone: 'dark',  music: 0.65, enter: 'push' },
    { id: 'saudade',     durations: [11000],                    color: '#2B2140', tone: 'dark',  music: 0.26, enter: 'dissolve' },
    { id: 'depoimentos', durations: [11000, 8500, 11500, 10500], color: '#F5EFE2', tone: 'light', music: 0.28, enter: 'dissolve' },
    { id: 'galera',      durations: [7500, 8500],               color: '#0B5588', tone: 'dark',  music: 1.00, enter: 'wipe' },
    { id: 'familia',     durations: [14500, 8000],              color: '#6B1D36', tone: 'dark',  music: 0.34, enter: 'dissolve' },
    { id: 'medalha',     durations: [null],                     color: '#0A1428', tone: 'dark',  music: 0.70, enter: 'dip', tap: 'back', cue: 108 },
    { id: 'recado',      durations: [null],                     color: '#0A3981', tone: 'dark',  music: 1.00, enter: 'rise', tap: 'none', cue: 118 },
    { id: 'musica',      durations: [null],                     color: '#0B4A52', tone: 'dark',  music: 0.50, enter: 'rise', tap: 'none' },
  ];
  const GATE_COLOR = '#0A3981';
  const VIDEO_ID = 'FVDyp4M900U';

  const $ = (id) => document.getElementById(id);
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => reducedQuery.matches;
  const music = window.StoryMusic || { start() {}, nudge() {}, setLevel() {}, setAudible() {}, jump() {}, position: () => 0 };

  const stage = $('stage');
  const chrome = $('story-chrome');
  const gate = $('scene-gate');
  const btnPause = $('btn-pause');
  const btnSound = $('btn-sound');
  const deskPrev = $('desk-prev');
  const deskNext = $('desk-next');

  CHAPTERS.forEach((c) => {
    c.el = document.querySelector(`[data-chapter="${c.id}"]`);
    c.el.style.backgroundColor = c.color;
    c.el.dataset.tone = c.tone;
    c.el.tabIndex = -1;
    c.el.inert = true;
    const bar = document.createElement('div');
    bar.className = 'pbar';
    c.bar = bar.appendChild(document.createElement('span'));
    $('progress-bars').appendChild(bar);
  });
  $('progress-bars').style.gridTemplateColumns = `repeat(${CHAPTERS.length}, minmax(0, 1fr))`;
  const indexOf = (id) => CHAPTERS.findIndex((c) => c.id === id);

  // -1 = abertura
  let chapter = -1;
  let step = 0;
  let elapsed = 0;
  let lastTick = 0;
  let paused = false;
  let holding = false;
  let soundOn = true;
  let videoTook = false;
  let cued = new Set();

  const storyStopped = () => paused || holding || document.hidden;

  const syncMusic = (opts) => music.setAudible(chapter >= 0 && soundOn && !storyStopped() && !videoTook, opts);

  /* ---------- recursos sob demanda ---------- */

  const loadImages = (i) => {
    CHAPTERS[i]?.el.querySelectorAll('img[data-src]').forEach((img) => {
      img.src = img.dataset.src;
      img.removeAttribute('data-src');
    });
  };

  const scripts = {};
  const loadScript = (src) => {
    scripts[src] ||= new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = () => { delete scripts[src]; s.remove(); reject(new Error(src)); };
      document.head.appendChild(s);
    });
    return scripts[src];
  };
  const loadConfetti = () => loadScript('./vendor/confetti.browser.js').catch(() => {});

  /* ---------- animação ---------- */

  const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const ENTRANCES = {
    up:    [{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'none' }],
    fade:  [{ opacity: 0 }, { opacity: 1 }],
    left:  [{ opacity: 0, transform: 'translateX(-28px)' }, { opacity: 1, transform: 'none' }],
    right: [{ opacity: 0, transform: 'translateX(28px)' }, { opacity: 1, transform: 'none' }],
    zoom:  [{ opacity: 0, transform: 'scale(1.08)' }, { opacity: 1, transform: 'none' }],
    stamp: [{ opacity: 0, transform: 'scale(0.86)' }, { opacity: 1, transform: 'none' }],
    toss:  [{ opacity: 0, transform: 'translateY(36px) rotate(-5deg) scale(0.94)' }, { opacity: 1, transform: 'none' }],
  };
  const DURATION = { fade: 800, zoom: 900, toss: 650 };

  let running = [];
  const animate = (el, frames, options) => {
    if (!el.animate) return null;
    const a = el.animate(frames, { easing: EASE, fill: 'backwards', ...options });
    running.push(a);
    return a;
  };
  // Toques rápidos: encerra o que estiver em andamento antes de começar de novo.
  const cancelAnimations = () => {
    running.forEach((a) => a.cancel());
    running = [];
    CHAPTERS.forEach((c) => c.el.classList.remove('is-leaving'));
    gate.classList.remove('is-leaving');
  };

  const playEntrances = (root, base) => {
    if (reduced()) return;
    root.querySelectorAll('[data-in]').forEach((el) => {
      const holder = el.closest('.step');
      if (holder && !holder.classList.contains('is-active')) return;
      const kind = el.dataset.in;
      animate(el, ENTRANCES[kind], { duration: DURATION[kind] || 520, delay: base + Number(el.dataset.delay || 0) });
    });
  };

  /* Retorna o atraso, em ms, antes de o conteúdo novo começar a entrar. */
  const transition = (from, to, kind, dir) => {
    if (reduced() || !from || !to.animate) return 0;
    from.classList.add('is-leaving');
    const done = (a) => { if (a) a.onfinish = () => from.classList.remove('is-leaving'); };
    const content = [...from.children];
    if (kind === 'dissolve' || kind === 'dip') {
      // Primeiro o conteúdo antigo some; só então a cor nova sobe, opaca, sem misturar as duas.
      const out = kind === 'dip' ? 320 : 180;
      content.forEach((el) => animate(el, [{ opacity: 1 }, { opacity: 0 }], { duration: out, fill: 'forwards' }));
      done(animate(to, [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: kind === 'dip' ? 520 : 380, delay: out }));
      return out + 200;
    }
    const frames = {
      push: [{ transform: `translateX(${100 * dir}%)` }, { transform: 'none' }],
      rise: [{ transform: `translateY(${100 * dir}%)` }, { transform: 'none' }],
      wipe: [{ clipPath: dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
    }[kind];
    done(animate(to, frames, { duration: 440 }));
    content.forEach((el) => animate(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }));
    return 240;
  };

  /* ---------- contador de anos ---------- */

  const yearEl = $('year-counter');
  let yearRaf = 0;
  const stopYear = () => { cancelAnimationFrame(yearRaf); yearEl.textContent = '2026'; };
  const runYear = (delay) => {
    stopYear();
    if (reduced()) return;
    let t = -delay;
    let prev = 0;
    yearEl.textContent = '1996';
    const tick = (now) => {
      if (prev && !storyStopped()) t += Math.min(100, now - prev);
      prev = now;
      const p = Math.min(1, Math.max(0, t / 3200));
      yearEl.textContent = String(Math.round(1996 + 30 * (1 - (1 - p) ** 2)));
      if (p < 1) yearRaf = requestAnimationFrame(tick);
    };
    yearRaf = requestAnimationFrame(tick);
  };

  /* ---------- medalhão ---------- */

  let trophy = null;
  let trophyPromise = null;
  const showFallback = () => {
    $('trophy-canvas').hidden = true;
    $('trophy-fallback').hidden = false;
    $('trophy-hint').hidden = true;
  };
  const loadTrophy = () => {
    trophyPromise ||= import('./trophy3d.js')
      .then((m) => m.createTrophy($('trophy-wrap'), $('trophy-canvas'), showFallback))
      .then((t) => { trophy = t; })
      .catch(showFallback);
    return trophyPromise;
  };
  const enterTrophy = () => {
    const slow = setTimeout(() => { if (!trophy) showFallback(); }, 4000);
    loadTrophy().then(() => {
      clearTimeout(slow);
      if (!trophy) return;
      $('trophy-canvas').hidden = false;
      $('trophy-fallback').hidden = true;
      $('trophy-hint').hidden = false;
      if (CHAPTERS[chapter]?.id === 'medalha') trophy.start(reduced());
    });
  };

  /* ---------- recado ---------- */

  const actions = $('finale-actions');
  let revealTimer = 0;
  let recadoConfetti = false;
  const COLORS = ['#FBBF24', '#38BDF8', '#4ADE80', '#FFFFFF', '#F59E0B'];
  const burst = () => loadConfetti().then(() => {
    if (!window.confetti) return;
    [0.25, 0.75].forEach((x) => window.confetti({
      particleCount: 60, spread: 68, origin: { x, y: 0.65 }, colors: COLORS, disableForReducedMotion: true,
    }));
  });

  const enterRecado = () => {
    const card = $('share-card');
    actions.classList.add('is-waiting');
    loadScript('./vendor/html-to-image.js').catch(() => {});
    // Enquanto as ações não aparecem, o cartão fica no centro.
    const wide = stage.clientWidth > stage.clientHeight * 1.2;
    const shift = wide ? `translateX(${(actions.offsetWidth + 16) / 2}px)` : `translateY(${(actions.offsetHeight + 12) / 2}px)`;
    card.style.transform = shift;
    revealTimer = setTimeout(() => {
      actions.classList.remove('is-waiting');
      card.style.transform = '';
      if (!reduced()) {
        animate(card, [{ transform: shift }, { transform: 'none' }], { duration: 600 });
        animate(actions, ENTRANCES.up, { duration: 600, delay: 150 });
      }
      if (!recadoConfetti) { recadoConfetti = true; burst(); }
    }, 3000);
  };
  const leaveRecado = () => {
    clearTimeout(revealTimer);
    $('share-card').style.transform = '';
  };

  /* ---------- vídeo ---------- */

  const playerBox = $('player');
  let frame = null;
  let yt = null;
  let ytReady = false;
  let ytApi = null;
  let videoConfetti = false;

  const loadYouTubeApi = () => {
    ytApi ||= new Promise((resolve, reject) => {
      window.onYouTubeIframeAPIReady = resolve;
      loadScript('https://www.youtube.com/iframe_api').catch((e) => { ytApi = null; reject(e); });
    });
    return ytApi;
  };

  const videoStarted = () => {
    if (CHAPTERS[chapter]?.id !== 'musica') return;
    videoTook = true;
    syncMusic();
    if (videoConfetti) return;
    videoConfetti = true;
    loadConfetti().then(() => {
      if (!window.confetti) return;
      // Tela própria atrás do player: o confete não cobre o vídeo.
      const shoot = window.confetti.create($('video-confetti'), { resize: true, disableForReducedMotion: true });
      [0.15, 0.85].forEach((x) => shoot({ particleCount: 80, spread: 80, startVelocity: 38, origin: { x, y: 0.75 }, colors: COLORS }));
    });
  };

  const videoFailed = () => {
    $('video-error').textContent = 'O vídeo não abriu aqui. Assista pelo link:';
    $('yt-link').classList.add('is-main');
  };

  const mountVideo = () => {
    if (frame) return;
    const params = new URLSearchParams({ enablejsapi: '1', playsinline: '1', rel: '0' });
    if (location.protocol.startsWith('http')) params.set('origin', location.origin);
    frame = document.createElement('iframe');
    frame.title = 'Vídeo: A Amizade, Fundo de Quintal';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = `https://www.youtube-nocookie.com/embed/${VIDEO_ID}?${params}`;
    playerBox.appendChild(frame);
    const mine = frame;
    loadYouTubeApi().then(() => {
      if (frame !== mine) return;
      yt = new window.YT.Player(mine, {
        events: {
          onReady: () => { ytReady = true; },
          onError: videoFailed,
          onStateChange: (e) => { if (e.data === window.YT.PlayerState.PLAYING) videoStarted(); },
        },
      });
    }).catch(videoFailed);
  };

  const pauseVideo = () => { try { if (ytReady) yt.pauseVideo(); } catch {} };
  const leaveVideo = () => {
    videoTook = false;
    if (ytReady) { pauseVideo(); return; }
    frame?.remove();
    frame = null;
    yt = null;
  };

  // Reserva se a API não carregar: o foco entrando no player indica o toque no play.
  window.addEventListener('blur', () => {
    setTimeout(() => { if (!ytReady && frame && document.activeElement === frame) videoStarted(); }, 0);
  });
  $('yt-link').addEventListener('click', () => { pauseVideo(); videoTook = true; syncMusic(); });

  /* ---------- navegação ---------- */

  const HOOKS = {
    estrada: { enter: (d) => runYear(d + 200), leave: stopYear },
    medalha: { enter: enterTrophy, leave: () => trophy?.stop() },
    recado: { enter: enterRecado, leave: leaveRecado },
    musica: { enter: mountVideo, leave: leaveVideo },
  };

  const updateBars = (ratio) => {
    CHAPTERS.forEach((c, i) => {
      let v = i < chapter ? 1 : 0;
      if (i === chapter) v = c.durations[0] === null ? 1 : (step + Math.min(1, ratio)) / c.durations.length;
      c.bar.style.transform = `scaleX(${v})`;
    });
  };

  const showStep = (c, n) => {
    c.el.querySelectorAll('.step').forEach((el) => {
      const on = Number(el.dataset.step) === n;
      el.classList.toggle('is-active', on);
      el.inert = !on;
    });
    c.el.dataset.at = String(n);
  };

  const go = (to, toStep = 0) => {
    if (to < 0 || to >= CHAPTERS.length) return;
    const next = CHAPTERS[to];
    const prev = CHAPTERS[chapter];
    const dir = to > chapter || (to === chapter && toStep > step) ? 1 : -1;
    const sameChapter = to === chapter;
    const fromEl = prev ? prev.el : gate;

    cancelAnimations();
    // O foco não pode ficar numa cena que vai sumir.
    const focused = document.activeElement;
    const refocus = !sameChapter && fromEl.contains(focused);

    if (!sameChapter) HOOKS[prev?.id]?.leave();
    chapter = to;
    step = toStep;
    elapsed = 0;
    lastTick = 0;

    loadImages(to);
    loadImages(to + 1);
    showStep(next, step);

    let delay = 0;
    if (!sameChapter) {
      fromEl.classList.remove('is-active');
      fromEl.inert = true;
      next.el.classList.add('is-active');
      next.el.inert = false;
      next.el.scrollTop = 0;
      delay = transition(fromEl, next.el, next.enter, dir);
      chrome.hidden = false;
      deskPrev.hidden = false;
      deskNext.hidden = false;
      stage.dataset.tone = next.tone;
      stage.style.backgroundColor = next.color;
      document.documentElement.style.setProperty('--bg', next.color);
      document.documentElement.dataset.tone = next.tone;
      if (refocus) next.el.focus({ preventScroll: true });
      playEntrances(next.el, delay);
      HOOKS[next.id]?.enter(delay);
    } else {
      playEntrances(next.el.querySelector('.step.is-active') || next.el, 0);
    }

    deskPrev.disabled = chapter === 0 && step === 0;
    deskNext.disabled = chapter === CHAPTERS.length - 1;
    updateBars(0);

    music.setLevel(next.music);
    if (next.cue && !cued.has(next.id)) {
      // Só na primeira entrada (até “Rever”): fora da janela do ponto, vai até ele, mesmo para trás.
      cued.add(next.id);
      const at = music.position();
      if (at < next.cue - 3 || at > next.cue + 6) music.jump(next.cue);
    }
    syncMusic();

    if (next.id === 'galera' || next.id === 'familia') loadTrophy();
    if (next.id === 'medalha') loadConfetti();
  };

  const next = () => {
    if (chapter < 0) return;
    if (step < CHAPTERS[chapter].durations.length - 1) go(chapter, step + 1);
    else go(chapter + 1, 0);
  };
  const back = () => {
    if (chapter < 0) return;
    if (step > 0) go(chapter, step - 1);
    else if (chapter > 0) go(chapter - 1, CHAPTERS[chapter - 1].durations.length - 1);
  };

  const tick = (now) => {
    const dur = CHAPTERS[chapter]?.durations[step];
    // Um intervalo grande (aba suspensa, travada) não conta como leitura.
    const dt = lastTick ? Math.min(now - lastTick, 100) : 0;
    lastTick = now;
    if (dur && !storyStopped()) {
      elapsed += dt;
      updateBars(elapsed / dur);
      if (elapsed >= dur) next();
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  const open = () => {
    if (chapter >= 0) return;
    music.setLevel(CHAPTERS[0].music);
    if (soundOn) music.start();
    go(0);
  };

  /* ---------- controles ---------- */

  $('btn-open').addEventListener('click', open);

  const setPaused = (value) => {
    paused = value;
    btnPause.setAttribute('aria-pressed', String(paused));
    btnPause.setAttribute('aria-label', paused ? 'Continuar história' : 'Pausar história');
    if (paused) pauseVideo();
    syncMusic();
  };
  btnPause.addEventListener('click', () => setPaused(!paused));

  btnSound.addEventListener('click', () => {
    soundOn = !soundOn;
    btnSound.setAttribute('aria-pressed', String(soundOn));
    try { if (ytReady && CHAPTERS[chapter]?.id === 'musica') soundOn ? yt.unMute() : yt.mute(); } catch {}
    syncMusic();
  });

  document.addEventListener('click', () => music.nudge());
  deskPrev.addEventListener('click', back);
  deskNext.addEventListener('click', next);
  $('btn-to-finale').addEventListener('click', () => go(indexOf('recado')));
  $('btn-to-music').addEventListener('click', () => go(indexOf('musica')));

  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    // Botões e links focados recebem Espaço e Enter normalmente.
    const onControl = e.target.closest?.('button, a, iframe');
    const activate = e.key === ' ' || e.key === 'Enter';
    if (chapter < 0) {
      if (activate && !onControl) { e.preventDefault(); open(); }
      return;
    }
    if (e.key === 'ArrowRight') next();
    else if (e.key === 'ArrowLeft') back();
    else if (e.key === ' ' && !onControl) {
      e.preventDefault();
      if (!e.repeat) setPaused(!paused);
    }
  });

  /* ---------- toque: avançar, voltar, arrastar e segurar ---------- */

  let pointer = null;
  let holdTimer = 0;
  const zoomed = () => (window.visualViewport?.scale || 1) > 1.01;

  const release = () => {
    clearTimeout(holdTimer);
    pointer = null;
    if (holding) { holding = false; syncMusic(); }
  };

  stage.addEventListener('pointerdown', (e) => {
    if (chapter < 0 || e.button > 0) return;
    if (pointer) { release(); return; } // segundo dedo: é pinça
    if (e.target.closest('button, a, iframe, .trophy-wrap, .player')) return;
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
    try { stage.setPointerCapture(e.pointerId); } catch {}
    holdTimer = setTimeout(() => { holding = true; syncMusic(); }, 220);
  });

  stage.addEventListener('pointerup', (e) => {
    if (!pointer || pointer.id !== e.pointerId) return;
    const dx = e.clientX - pointer.x;
    const dy = e.clientY - pointer.y;
    const quick = performance.now() - pointer.t < 300;
    const held = holding;
    release();
    if (zoomed()) return;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      dx < 0 ? next() : back();
      return;
    }
    if (held || !quick || Math.abs(dx) > 12 || Math.abs(dy) > 12) return;
    const mode = CHAPTERS[chapter].tap || 'both';
    if (mode === 'none') return;
    const r = stage.getBoundingClientRect();
    if ((e.clientX - r.left) / r.width < 0.28) back();
    else if (mode === 'both') next();
  });

  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  window.addEventListener('blur', release);
  stage.addEventListener('contextmenu', (e) => { if (!e.target.closest('a, iframe')) e.preventDefault(); });
  window.visualViewport?.addEventListener('resize', () => { stage.classList.toggle('is-zoomed', zoomed()); });

  document.addEventListener('visibilitychange', () => {
    lastTick = 0;
    if (document.hidden) { release(); pauseVideo(); }
    syncMusic({ immediate: document.hidden });
  });
  window.addEventListener('pagehide', () => music.setAudible(false, { immediate: true }));

  /* ---------- aplaudir, baixar, compartilhar, rever ---------- */

  const status = $('finale-status');

  $('btn-applause').addEventListener('click', () => {
    navigator.vibrate?.([20, 30, 20]);
    burst();
  });

  $('btn-download').addEventListener('click', async () => {
    const label = $('download-label');
    label.textContent = 'Gerando…';
    // Cópia em tamanho fixo: o PNG sai igual em qualquer tela.
    const holder = document.createElement('div');
    holder.className = 'export-holder';
    const card = $('share-card').cloneNode(true);
    card.removeAttribute('id');
    card.removeAttribute('style');
    holder.appendChild(card);
    document.body.appendChild(holder);
    try {
      await loadScript('./vendor/html-to-image.js');
      await card.querySelector('img').decode();
      await document.fonts?.ready;
      let url;
      try {
        url = await window.htmlToImage.toPng(card, { pixelRatio: 2.5 });
      } catch {
        url = await window.htmlToImage.toPng(card, { pixelRatio: 2, skipFonts: true });
      }
      const link = document.createElement('a');
      link.download = 'homenagem-mestre-modbus.png';
      link.href = url;
      link.click();
      status.textContent = 'Cartão baixado.';
    } catch {
      status.textContent = 'Não deu para gerar a imagem. Tente de novo ou tire um print do cartão.';
    } finally {
      holder.remove();
      label.textContent = 'Baixar cartão';
    }
  });

  $('btn-share').addEventListener('click', async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Para Xandão, Mestre Modbus | Grupo LIP',
          text: 'Olha a homenagem que todo o Grupo LIP preparou para Xandão.',
          url,
        });
        status.textContent = 'Homenagem compartilhada.';
        return;
      }
      await navigator.clipboard.writeText(url);
      status.textContent = 'Link copiado.';
    } catch (err) {
      // Fechar a folha de compartilhamento não é erro.
      status.textContent = err?.name === 'AbortError' ? '' : 'Não deu para copiar. Copie o endereço na barra do navegador.';
    }
  });

  $('btn-replay').addEventListener('click', () => {
    cued = new Set();
    recadoConfetti = false;
    videoConfetti = false;
    status.textContent = '';
    setPaused(false);
    music.jump(0);
    go(0);
  });
})();
