(() => {
  'use strict';

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Initialize Lucide icons
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }

  // Story configuration (generous relaxed reading durations; null = manual advance)
  const SCENE_DURATIONS = [8500, 11000, 13500, 15000, 14000, 15500, 18000, null, null];
  const TOTAL_SCENES = SCENE_DURATIONS.length;
  const BACKDROPS = {
    gate: '#071a3d',
    0: '#061d4a',
    1: '#d8cdb8',
    2: '#052f27',
    3: '#6f2210',
    4: '#073b61',
    5: '#3d101f',
    6: '#d8cdb8',
    7: '#050b16',
    8: '#071e46',
  };

  // Elements
  const stage = document.getElementById('stage');
  const backdrop = document.getElementById('desktop-backdrop');
  const storyChrome = document.getElementById('story-chrome');
  const gateEl = document.getElementById('scene-gate');
  const scenes = Array.from({ length: TOTAL_SCENES }, (_, i) => document.getElementById(`scene-${i}`));
  const pbars = Array.from({ length: TOTAL_SCENES }, (_, i) => document.querySelector(`[data-pbar="${i}"]`));
  const deskPrev = document.getElementById('desk-prev');
  const deskNext = document.getElementById('desk-next');
  const btnPause = document.getElementById('btn-pause');
  const btnSound = document.getElementById('btn-sound');

  // State
  let current = -1; // -1 = Gate
  let isPaused = false;
  let isHoldPaused = false;
  let soundOn = true;
  let elapsed = 0;
  let lastTick = 0;
  let tickRaf = null;
  let sceneTl = null;
  let audioCtx = null;

  // Gentle Web Audio celebratory chime (unlocked on first tap)
  const playChime = (freq = 523.25, dur = 0.24, vol = 0.055) => {
    if (!soundOn) return;
    try {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(vol, audioCtx.currentTime + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur + 0.02);
    } catch {}
  };

  const playChord = () => {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
      setTimeout(() => playChime(n, 0.45, 0.045), i * 80);
    });
  };

  // GSAP Per-Scene Kinetic Timelines
  const animateSceneEnter = (idx) => {
    if (sceneTl) { sceneTl.kill(); sceneTl = null; }
    if (!window.gsap || prefersReduced) return;
    const g = window.gsap;

    if (idx === 0) {
      sceneTl = g.timeline()
        .from('#scene-0 .k1', { y: 20, opacity: 0, duration: 0.48, ease: 'power3.out' })
        .from('#scene-0 .k2', { y: 22, opacity: 0, duration: 0.55, ease: 'power3.out' }, '+=0.15')
        .from('#scene-0 .k3', { y: 20, opacity: 0, duration: 0.5, ease: 'power3.out' }, '+=0.15')
        .from('#scene-0 .k4', { scale: 0.9, y: 24, opacity: 0, duration: 0.65, ease: 'power3.out' }, '+=0.12');
    } else if (idx === 1) {
      sceneTl = g.from('#scene-1 .s2-item', {
        y: 26, opacity: 0, scale: 0.94, duration: 0.62, stagger: 0.1, ease: 'power3.out',
      });
    } else if (idx === 2) {
      const counter = { val: 1996 };
      const el = document.getElementById('year-counter');
      sceneTl = g.timeline()
        .from('#scene-2 .s3-item', { y: 24, opacity: 0, duration: 0.55, stagger: 0.08, ease: 'power3.out' })
        .to(counter, {
          val: 2026,
          duration: 1.55,
          ease: 'power2.out',
          onUpdate: () => { if (el) el.textContent = String(Math.round(counter.val)); },
        }, 0.15);
    } else if (idx === 3) {
      sceneTl = g.timeline()
        .from('#scene-3 .s4-item', { y: 18, opacity: 0, duration: 0.45, stagger: 0.08, ease: 'power3.out' })
        .from('#scene-3 .c-item', { y: 12, opacity: 0, duration: 0.36, stagger: 0.05, ease: 'power3.out' }, 0.2);
    } else if (idx === 4) {
      sceneTl = g.timeline()
        .from('#scene-4 .s5-item', { y: 18, opacity: 0, duration: 0.48, stagger: 0.09, ease: 'power3.out' })
        .from('#scene-4 .polaroid', { scale: 0.88, y: 24, opacity: 0, duration: 0.52, stagger: 0.09, ease: 'power3.out' }, 0.2);
    } else if (idx === 5) {
      sceneTl = g.timeline()
        .from('#scene-5 .f-item', { y: 18, opacity: 0, duration: 0.48, stagger: 0.1, ease: 'power3.out' })
        .from('#scene-5 .fam-card', { scale: 0.92, y: 20, opacity: 0, duration: 0.48, stagger: 0.09, ease: 'power3.out' }, 0.2);
    } else if (idx === 6) {
      sceneTl = g.from('#scene-6 .t-item', {
        y: 18, opacity: 0, duration: 0.5, stagger: 0.14, ease: 'power3.out',
      });
    } else if (idx === 7) {
      sceneTl = g.from('#scene-7 .s6-item', { y: 20, opacity: 0, duration: 0.55, stagger: 0.1, ease: 'power3.out' });
      if (typeof window.__spinTrophy === 'function') window.__spinTrophy();
    } else if (idx === 8) {
      sceneTl = g.timeline()
        .from('#scene-8 .share-card', { scale: 0.94, y: 24, opacity: 0, duration: 0.6, ease: 'power3.out' })
        .from('#scene-8 .finale-actions', { y: 20, opacity: 0, duration: 0.48, ease: 'power3.out' }, '-=0.25');
      fireConfetti(true);
    }
  };

  // Update Progress Bars
  const updateBars = (activeRatio = 0) => {
    pbars.forEach((bar, i) => {
      if (!bar) return;
      if (i < current) bar.style.transform = 'scaleX(1)';
      else if (i === current) bar.style.transform = `scaleX(${Math.min(1, Math.max(0, activeRatio))})`;
      else bar.style.transform = 'scaleX(0)';
    });
  };

  // Auto-advance Timer Loop
  const stopTimer = () => {
    if (tickRaf) { cancelAnimationFrame(tickRaf); tickRaf = null; }
  };

  const runTimer = (now) => {
    if (current < 0) return;
    const dur = SCENE_DURATIONS[current];
    if (!dur) {
      updateBars(1);
      return;
    }
    if (!lastTick) lastTick = now;
    const dt = now - lastTick;
    lastTick = now;
    if (!isPaused && !isHoldPaused) {
      elapsed += dt;
      const ratio = elapsed / dur;
      updateBars(ratio);
      if (ratio >= 1) {
        goToScene(current + 1);
        return;
      }
    }
    tickRaf = requestAnimationFrame(runTimer);
  };

  // Switch Scene
  const goToScene = (idx) => {
    if (idx < 0 || idx >= TOTAL_SCENES) return;
    closePolaroid();
    current = idx;
    elapsed = 0;
    lastTick = 0;
    stopTimer();

    if (gateEl) gateEl.classList.remove('is-active');
    if (storyChrome) storyChrome.hidden = false;
    if (deskPrev) deskPrev.hidden = false;
    if (deskNext) deskNext.hidden = false;

    if (stage) stage.dataset.sceneTheme = String(idx);
    if (backdrop) backdrop.style.background = BACKDROPS[idx] || BACKDROPS.gate;

    scenes.forEach((sc, i) => {
      if (sc) sc.classList.toggle('is-active', i === idx);
    });

    // Reset progress visual
    updateBars(SCENE_DURATIONS[idx] ? 0 : 1);

    // Subtle chime scaled upward per chapter
    const notes = [392.0, 440.0, 493.88, 523.25, 587.33, 622.25, 659.25, 739.99, 783.99];
    playChime(notes[idx] || 523.25, 0.22, 0.04);

    animateSceneEnter(idx);
    tickRaf = requestAnimationFrame(runTimer);
  };

  // Open Gate button
  document.getElementById('btn-open')?.addEventListener('click', () => {
    playChord();
    goToScene(0);
  });

  // Pause & Sound Controls
  const updatePauseIcon = () => {
    if (!btnPause) return;
    btnPause.setAttribute('aria-pressed', isPaused ? 'true' : 'false');
    btnPause.innerHTML = `<i data-lucide="${isPaused ? 'play' : 'pause'}"></i>`;
    if (window.lucide) window.lucide.createIcons();
  };

  btnPause?.addEventListener('click', (e) => {
    e.stopPropagation();
    isPaused = !isPaused;
    updatePauseIcon();
  });

  btnSound?.addEventListener('click', (e) => {
    e.stopPropagation();
    soundOn = !soundOn;
    btnSound.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    btnSound.innerHTML = `<i data-lucide="${soundOn ? 'volume-2' : 'volume-x'}"></i>`;
    if (window.lucide) window.lucide.createIcons();
    if (soundOn) playChime(587.33, 0.16, 0.04);
  });

  // Desktop flanking arrows
  deskPrev?.addEventListener('click', () => goToScene(Math.max(0, current - 1)));
  deskNext?.addEventListener('click', () => goToScene(Math.min(TOTAL_SCENES - 1, current + 1)));
  document.getElementById('btn-to-finale')?.addEventListener('click', () => goToScene(8));

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (current < 0) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        playChord();
        goToScene(0);
      }
      return;
    }
    if (e.key === 'ArrowRight') goToScene(Math.min(TOTAL_SCENES - 1, current + 1));
    else if (e.key === 'ArrowLeft') goToScene(Math.max(0, current - 1));
    else if (e.key === ' ') {
      e.preventDefault();
      isPaused = !isPaused;
      updatePauseIcon();
    } else if (e.key === 'Escape') {
      closePolaroid();
    }
  });

  // Touch / Tap navigation (left 28% back, right 72% next) + Hold to pause
  let holdTimer = null;
  let pointerStartX = 0;
  let pointerStartY = 0;
  let pointerDownTime = 0;
  let navBlocked = false;

  stage?.addEventListener('pointerdown', (e) => {
    if (current < 0) return;
    navBlocked = Boolean(e.target.closest('button, a, canvas, .no-tap-nav'));
    if (navBlocked) return;
    pointerStartX = e.clientX;
    pointerStartY = e.clientY;
    pointerDownTime = performance.now();
    holdTimer = setTimeout(() => { isHoldPaused = true; }, 220);
  });

  stage?.addEventListener('pointerup', (e) => {
    if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
    const wasHeld = isHoldPaused;
    isHoldPaused = false;
    if (current < 0 || navBlocked || wasHeld) return;

    const dx = e.clientX - pointerStartX;
    const dy = e.clientY - pointerStartY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0 && current < TOTAL_SCENES - 1) goToScene(current + 1);
      else if (dx > 0 && current > 0) goToScene(current - 1);
      return;
    }
    if (performance.now() - pointerDownTime < 260 && Math.abs(dx) < 12 && Math.abs(dy) < 12) {
      const r = stage.getBoundingClientRect();
      const relX = (e.clientX - r.left) / r.width;
      if (relX < 0.28) goToScene(Math.max(0, current - 1));
      else if (current < 7) goToScene(Math.min(TOTAL_SCENES - 1, current + 1));
    }
  });

  stage?.addEventListener('pointercancel', () => {
    if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
    isHoldPaused = false;
  });

  // Polaroid Modal (Scene 5)
  const polaroidData = [
    { src: './assets/galera-grupo-lip.jpg', title: 'Todo o Grupo LIP', pos: '50% 58%' },
    { src: './assets/xandao-bracos-abertos.jpg', title: 'Braços abertos', pos: '50% 35%' },
    { src: './assets/galera-por-do-sol.jpg', title: 'Pôr do sol na Bahia', pos: '50% 62%' },
    { src: './assets/galera-barco-1.jpg', title: 'Todo mundo a bordo', pos: '50% 42%' },
  ];
  const polModal = document.getElementById('pol-modal');
  const polImg = document.getElementById('pol-modal-img');
  const polTitle = document.getElementById('pol-modal-title');

  const closePolaroid = () => {
    if (!polModal) return;
    polModal.hidden = true;
    isHoldPaused = false;
  };

  const familyData = [
    { src: './assets/familia-juntas.jpg', title: 'Pai presente', pos: '50% 30%' },
    { src: './assets/familia-isa-filhas.jpg', title: 'Isa, Flávia e Fernanda', pos: '50% 35%' },
    { src: './assets/familia-bahia.jpg', title: 'Amor em família', pos: '50% 25%' },
    { src: './assets/familia-piscina.jpg', title: 'Carinho de pai', pos: '50% 28%' },
  ];

  const openPhotoModal = (item) => {
    if (!item || !polModal) return;
    if (polImg) { polImg.src = item.src; polImg.alt = item.title; polImg.style.objectPosition = item.pos; }
    if (polTitle) polTitle.textContent = item.title;
    polModal.hidden = false;
    isHoldPaused = true;
    playChime(659.25, 0.14, 0.035);
  };

  document.querySelectorAll('.polaroid').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openPhotoModal(polaroidData[Number(btn.dataset.pol)]);
    });
  });

  document.querySelectorAll('.fam-card').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openPhotoModal(familyData[Number(btn.dataset.fam)]);
    });
  });

  document.getElementById('pol-close')?.addEventListener('click', closePolaroid);
  polModal?.addEventListener('click', (e) => {
    if (e.target === polModal) closePolaroid();
  });

  // Confetti & Applause (Persistent)
  const APPLAUSE_KEY = 'mestre_modbus_aplausos_v3';
  const appNumEl = document.getElementById('app-num');
  let applauseCount = 0;
  try {
    applauseCount = Math.max(0, parseInt(localStorage.getItem(APPLAUSE_KEY) || '0', 10) || 0);
  } catch { applauseCount = 0; }
  if (appNumEl) appNumEl.textContent = String(applauseCount);

  const fireConfetti = (big = false) => {
    if (!window.confetti || prefersReduced) return;
    const colors = ['#FBBF24', '#38BDF8', '#4ADE80', '#FFFFFF', '#F59E0B'];
    if (big) {
      window.confetti({ particleCount: 70, spread: 68, origin: { x: 0.25, y: 0.65 }, colors });
      window.confetti({ particleCount: 70, spread: 68, origin: { x: 0.75, y: 0.65 }, colors });
    } else {
      window.confetti({ particleCount: 55, spread: 60, origin: { y: 0.68 }, colors });
    }
  };

  document.getElementById('btn-applause')?.addEventListener('click', () => {
    applauseCount += 1;
    if (appNumEl) appNumEl.textContent = String(applauseCount);
    try { localStorage.setItem(APPLAUSE_KEY, String(applauseCount)); } catch {}
    if (navigator.vibrate) { try { navigator.vibrate([20, 30, 20]); } catch {} }
    playChord();
    fireConfetti(true);
  });

  // Download Share Card as PNG (html-to-image)
  const btnDownload = document.getElementById('btn-download');
  const dlLabel = document.getElementById('download-label');
  const statusEl = document.getElementById('finale-status');

  btnDownload?.addEventListener('click', async () => {
    const card = document.getElementById('share-card');
    if (!card || !window.htmlToImage) {
      if (statusEl) statusEl.textContent = 'Exportação indisponível neste navegador.';
      return;
    }
    if (dlLabel) dlLabel.textContent = 'Gerando imagem…';
    try {
      let dataUrl;
      try {
        dataUrl = await window.htmlToImage.toPng(card, { pixelRatio: 2.5, cacheBust: true });
      } catch {
        dataUrl = await window.htmlToImage.toPng(card, { pixelRatio: 2, skipFonts: true });
      }
      const link = document.createElement('a');
      link.download = 'homenagem-mestre-modbus.png';
      link.href = dataUrl;
      link.click();
      if (statusEl) statusEl.textContent = 'Cartão baixado.';
      playChime(783.99, 0.25, 0.045);
    } catch {
      if (statusEl) statusEl.textContent = 'Não deu para gerar a imagem. Tente de novo ou tire um print do cartão.';
    } finally {
      if (dlLabel) dlLabel.textContent = 'Baixar cartão';
    }
  });

  // Share Button
  document.getElementById('btn-share')?.addEventListener('click', async () => {
    const payload = {
      title: 'Para Xandão, Mestre Modbus | Grupo LIP',
      text: 'Olha a homenagem que todo o Grupo LIP preparou para Xandão.',
      url: window.location.href,
    };
    try {
      if (navigator.share) {
        await navigator.share(payload);
        if (statusEl) statusEl.textContent = 'Homenagem compartilhada.';
        return;
      }
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(window.location.href);
      } else {
        const inp = document.createElement('input');
        inp.value = window.location.href;
        document.body.appendChild(inp);
        inp.select();
        document.execCommand('copy');
        inp.remove();
      }
      if (statusEl) statusEl.textContent = 'Link copiado.';
    } catch {
      if (statusEl) statusEl.textContent = 'Não deu para copiar. Copie o endereço na barra do navegador.';
    }
  });

  // Replay Button
  document.getElementById('btn-replay')?.addEventListener('click', () => {
    isPaused = false;
    updatePauseIcon();
    goToScene(0);
  });
})();
