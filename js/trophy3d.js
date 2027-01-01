import * as THREE from '../vendor/three.module.min.js';

function createEngravedTexture(side) {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const bg = ctx.createRadialGradient(size / 2, size * 0.42, 40, size / 2, size / 2, size * 0.5);
  if (side === 'front') {
    bg.addColorStop(0, '#1B5FC4');
    bg.addColorStop(0.7, '#0B357A');
    bg.addColorStop(0.84, '#072252');
    bg.addColorStop(0.85, '#F5C443');
    bg.addColorStop(1, '#B47911');
  } else {
    bg.addColorStop(0, '#FCE07A');
    bg.addColorStop(0.55, '#D99B26');
    bg.addColorStop(0.85, '#B47911');
    bg.addColorStop(1, '#85530A');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = side === 'front' ? 'rgba(253, 224, 71, 0.85)' : 'rgba(65, 36, 4, 0.45)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.405, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 3;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.365, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const line = (text, y, font, color) => {
    ctx.font = font;
    if (color) ctx.fillStyle = color;
    ctx.fillText(text, size / 2, y);
  };

  if (side === 'front') {
    line('★  HONRA AO MÉRITO  ★', 290, '700 44px "JetBrains Mono", monospace', '#FDE047');
    line('Mestre', 435, '600 112px "Fraunces", Georgia, serif', '#FFFFFF');
    line('Modbus', 545, 'italic 600 112px "Fraunces", Georgia, serif', '#FDE047');
    line('ALEXANDRE "XANDÃO" RIBEIRO', 650, '700 38px "DM Sans", sans-serif', 'rgba(255,255,255,0.92)');
    line('SALVADOR · BA · 30 ANOS', 725, '700 34px "JetBrains Mono", monospace', '#FDE68A');
  } else {
    line('CONCEDIDO POR', 320, '700 44px "JetBrains Mono", monospace', '#2B1902');
    line('Grupo', 460, '600 104px "Fraunces", Georgia, serif');
    line('LIP', 565, '600 104px "Fraunces", Georgia, serif');
    line('Respeito e admiração', 670, '700 38px "DM Sans", sans-serif');
    line('DESDE 1996', 738, '700 34px "JetBrains Mono", monospace');
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createStudioEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#0c172e');
  [
    [10, 10, '#fff3cc', [5, 5, 6]],
    [10, 10, '#7dd3fc', [-6, 3, 4]],
    [12, 6, '#fef08a', [0, -6, -5]],
  ].forEach(([w, h, color, pos]) => {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color }));
    panel.position.set(...pos);
    panel.lookAt(0, 0, 0);
    envScene.add(panel);
  });
  const target = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return target.texture;
}

function buildMedal() {
  const medal = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: '#F5C443', metalness: 0.94, roughness: 0.22 });
  medal.add(new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.14, 32, 96), gold));

  const innerRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.56, 0.045, 20, 96),
    new THREE.MeshStandardMaterial({ color: '#FFE58F', metalness: 0.98, roughness: 0.15 })
  );
  innerRim.position.z = 0.12;
  medal.add(innerRim);
  const innerBack = innerRim.clone();
  innerBack.position.z = -0.12;
  medal.add(innerBack);

  const edge = new THREE.CylinderGeometry(1.72, 1.72, 0.24, 96);
  edge.rotateX(Math.PI / 2);
  medal.add(new THREE.Mesh(edge, gold));

  const face = new THREE.CircleGeometry(1.66, 96);
  const front = new THREE.Mesh(face, new THREE.MeshStandardMaterial({
    map: createEngravedTexture('front'), metalness: 0.65, roughness: 0.26,
  }));
  front.position.z = 0.126;
  medal.add(front);
  const back = new THREE.Mesh(face, new THREE.MeshStandardMaterial({
    map: createEngravedTexture('back'), metalness: 0.85, roughness: 0.22,
  }));
  back.rotation.y = Math.PI;
  back.position.z = -0.126;
  medal.add(back);

  const bail = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 16, 40), gold);
  bail.position.y = 1.98;
  medal.add(bail);
  return medal;
}

const EMERGE = 1.5; // s surgindo do escuro
const HOLD = 3; // s parado de frente

export async function createTrophy(wrap, canvas, onLost) {
  // As gravações usam as fontes da página; espera antes de desenhar.
  await Promise.all([
    document.fonts?.load('600 112px Fraunces'),
    document.fonts?.load('italic 600 112px Fraunces'),
    document.fonts?.load('700 38px "DM Sans"'),
    document.fonts?.load('700 34px "JetBrains Mono"'),
  ]).catch(() => {});

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  scene.environment = createStudioEnv(renderer);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);

  const light = (color, intensity, pos) => {
    const l = new THREE.DirectionalLight(color, intensity);
    l.position.set(...pos);
    scene.add(l);
  };
  light('#fff4d4', 2.6, [4, 5, 6]);
  light('#7dd3fc', 1.4, [-5, 2, 4]);
  light('#fde047', 1.8, [0, -4, -5]);
  scene.add(new THREE.AmbientLight('#ffffff', 0.45));

  const medal = buildMedal();
  scene.add(medal);

  let raf = 0;
  let still = false;
  let t = 0;
  let prev = 0;
  let dragging = null;
  let offY = 0;
  let offX = 0;
  let velY = 0;
  let idle = 10;

  const draw = () => renderer.render(scene, camera);

  const pose = (dt) => {
    const e = still ? 1 : Math.min(1, t / EMERGE);
    const eased = 1 - (1 - e) ** 3;
    const sway = still ? 0 : Math.max(0, t - EMERGE - HOLD);
    const amp = Math.min(1, sway / 2);

    if (!dragging) {
      idle += dt;
      offY += velY * dt;
      velY *= Math.exp(-3.7 * dt);
      // Depois do arrasto, volta sozinho para a face da frente.
      if (idle > 1.4) {
        const home = Math.round(offY / (Math.PI * 2)) * Math.PI * 2;
        const k = 1 - Math.exp(-2.4 * dt);
        offY += (home - offY) * k;
        offX += (0 - offX) * k;
      }
    }

    medal.rotation.y = offY + (1 - eased) * -2.4 + Math.sin(sway * 0.9) * 0.28 * amp;
    medal.rotation.x = offX + (1 - eased) * 0.35 + Math.sin(sway * 0.6) * 0.06 * amp;
    medal.scale.setScalar(0.72 + 0.28 * eased);
    renderer.toneMappingExposure = 0.03 + 1.15 * e * e;
  };

  const loop = (now) => {
    const dt = prev ? Math.min(0.05, (now - prev) / 1000) : 0;
    prev = now;
    t += dt;
    pose(dt);
    draw();
    raf = requestAnimationFrame(loop);
  };

  const resize = () => {
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Enquadra a medalha com a argola (cerca de 4,2 de altura e 3,8 de largura).
    const half = Math.tan((camera.fov * Math.PI) / 360);
    camera.position.set(0, 0.12, Math.max(4.75 / (2 * half), 4.15 / (2 * half * camera.aspect)));
    camera.updateProjectionMatrix();
    if (!raf) draw();
  };
  if (window.ResizeObserver) new ResizeObserver(resize).observe(wrap);
  resize();

  wrap.addEventListener('pointerdown', (e) => {
    dragging = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp };
    velY = 0;
    t = Math.max(t, EMERGE);
    wrap.setPointerCapture?.(e.pointerId);
  });
  wrap.addEventListener('pointermove', (e) => {
    if (!dragging || dragging.id !== e.pointerId) return;
    const dx = e.clientX - dragging.x;
    const dy = e.clientY - dragging.y;
    const dt = Math.max(0.008, (e.timeStamp - dragging.at) / 1000);
    dragging = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp };
    offY += dx * 0.011;
    offX = Math.max(-0.7, Math.min(0.7, offX + dy * 0.008));
    velY = (dx * 0.011) / dt;
    if (still) { velY = 0; idle = 0; pose(0); draw(); }
  });
  const end = () => { dragging = null; idle = 0; };
  wrap.addEventListener('pointerup', end);
  wrap.addEventListener('pointercancel', end);

  canvas.addEventListener('webglcontextlost', () => { cancelAnimationFrame(raf); raf = 0; onLost(); });

  const stop = () => { cancelAnimationFrame(raf); raf = 0; };

  return {
    start(reducedMotion) {
      stop();
      still = reducedMotion;
      t = 0;
      prev = 0;
      offX = 0;
      offY = 0;
      velY = 0;
      idle = 10;
      resize();
      pose(0);
      draw();
      if (!still) raf = requestAnimationFrame(loop);
    },
    stop,
  };
}
