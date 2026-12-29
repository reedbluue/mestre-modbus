import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.min.js';

function createEngravedTexture(side) {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // Deep royal cobalt enamel center with gold metallic rim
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

  // Concentric engraved rings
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

  if (side === 'front') {
    ctx.fillStyle = '#FDE047';
    ctx.font = '700 44px "JetBrains Mono", monospace';
    ctx.fillText('★  HONRA AO MÉRITO  ★', size / 2, 290);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 112px "Fraunces", Georgia, serif';
    ctx.fillText('Mestre', size / 2, 435);
    ctx.fillStyle = '#FDE047';
    ctx.font = 'italic 600 112px "Fraunces", Georgia, serif';
    ctx.fillText('Modbus', size / 2, 545);

    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '700 38px "DM Sans", sans-serif';
    ctx.fillText('ALEXANDRE "XANDÃO" RIBEIRO', size / 2, 650);

    ctx.fillStyle = '#FDE68A';
    ctx.font = '700 34px "JetBrains Mono", monospace';
    ctx.fillText('SALVADOR · BA · 30 ANOS', size / 2, 725);
  } else {
    ctx.fillStyle = '#2B1902';
    ctx.font = '700 44px "JetBrains Mono", monospace';
    ctx.fillText('CONCEDIDO POR', size / 2, 320);

    ctx.font = '600 104px "Fraunces", Georgia, serif';
    ctx.fillText('Grupo', size / 2, 460);
    ctx.fillText('LIP', size / 2, 565);

    ctx.font = '700 38px "DM Sans", sans-serif';
    ctx.fillText('Respeito e admiração', size / 2, 670);

    ctx.font = '700 34px "JetBrains Mono", monospace';
    ctx.fillText('DESDE 1996', size / 2, 738);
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

  const panel1 = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshBasicMaterial({ color: '#fff3cc' })
  );
  panel1.position.set(5, 5, 6);
  panel1.lookAt(0, 0, 0);
  envScene.add(panel1);

  const panel2 = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshBasicMaterial({ color: '#7dd3fc' })
  );
  panel2.position.set(-6, 3, 4);
  panel2.lookAt(0, 0, 0);
  envScene.add(panel2);

  const panel3 = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 6),
    new THREE.MeshBasicMaterial({ color: '#fef08a' })
  );
  panel3.position.set(0, -6, -5);
  panel3.lookAt(0, 0, 0);
  envScene.add(panel3);

  const target = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return target.texture;
}

function initTrophy() {
  const canvas = document.getElementById('trophy-canvas');
  const wrap = document.getElementById('trophy-wrap');
  const fallback = document.getElementById('trophy-fallback');
  if (!canvas || !wrap) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    canvas.hidden = true;
    if (fallback) fallback.hidden = false;
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const scene = new THREE.Scene();
  scene.environment = createStudioEnv(renderer);

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(0, 0, 6.2);

  // Three-point studio lighting
  const key = new THREE.DirectionalLight('#fff4d4', 2.6);
  key.position.set(4, 5, 6);
  scene.add(key);

  const fill = new THREE.DirectionalLight('#7dd3fc', 1.4);
  fill.position.set(-5, 2, 4);
  scene.add(fill);

  const rim = new THREE.DirectionalLight('#fde047', 1.8);
  rim.position.set(0, -4, -5);
  scene.add(rim);

  scene.add(new THREE.AmbientLight('#ffffff', 0.45));

  // Build Medallion Group
  const medal = new THREE.Group();

  const goldMat = new THREE.MeshStandardMaterial({
    color: '#F5C443',
    metalness: 0.94,
    roughness: 0.22,
  });

  const rimGeo = new THREE.TorusGeometry(1.74, 0.14, 32, 96);
  const rimMesh = new THREE.Mesh(rimGeo, goldMat);
  medal.add(rimMesh);

  const innerRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.56, 0.045, 20, 96),
    new THREE.MeshStandardMaterial({ color: '#FFE58F', metalness: 0.98, roughness: 0.15 })
  );
  innerRim.position.z = 0.12;
  medal.add(innerRim);

  const innerRimBack = innerRim.clone();
  innerRimBack.position.z = -0.12;
  medal.add(innerRimBack);

  // Core cylinder edge
  const edgeGeo = new THREE.CylinderGeometry(1.72, 1.72, 0.24, 96);
  edgeGeo.rotateX(Math.PI / 2);
  const edgeMesh = new THREE.Mesh(edgeGeo, goldMat);
  medal.add(edgeMesh);

  // Front & back engraved faces
  const faceGeo = new THREE.CircleGeometry(1.66, 96);
  const frontMat = new THREE.MeshStandardMaterial({
    map: createEngravedTexture('front'),
    metalness: 0.65,
    roughness: 0.26,
  });
  const frontFace = new THREE.Mesh(faceGeo, frontMat);
  frontFace.position.z = 0.126;
  medal.add(frontFace);

  const backMat = new THREE.MeshStandardMaterial({
    map: createEngravedTexture('back'),
    metalness: 0.85,
    roughness: 0.22,
  });
  const backFace = new THREE.Mesh(faceGeo, backMat);
  backFace.rotation.y = Math.PI;
  backFace.position.z = -0.126;
  medal.add(backFace);

  // Decorative brass star ring bail at top
  const bail = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 16, 40), goldMat);
  bail.position.y = 1.98;
  medal.add(bail);

  scene.add(medal);

  const resize = () => {
    const w = Math.max(200, wrap.clientWidth);
    const h = Math.max(200, wrap.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w < 380 ? 8.1 : 7.5;
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener('resize', resize);

  // Drag / touch 360° spin with smooth momentum
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let rotY = -0.25;
  let rotX = 0.08;
  let velY = 0;
  let velX = 0;

  wrap.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    velY = 0;
    velX = 0;
    wrap.setPointerCapture?.(e.pointerId);
  });

  wrap.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    velY = dx * 0.011;
    velX = dy * 0.008;
    rotY += velY;
    rotX = Math.max(-0.7, Math.min(0.7, rotX + velX));
  });

  const endDrag = () => { dragging = false; };
  wrap.addEventListener('pointerup', endDrag);
  wrap.addEventListener('pointercancel', endDrag);

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const animate = () => {
    requestAnimationFrame(animate);
    if (!dragging) {
      rotY += velY;
      rotX = Math.max(-0.7, Math.min(0.7, rotX + velX));
      velY *= 0.94;
      velX *= 0.94;
      if (!prefersReduced && Math.abs(velY) < 0.001) {
        rotY += 0.0065;
      }
    }
    medal.rotation.y = rotY;
    medal.rotation.x = rotX;
    renderer.render(scene, camera);
  };
  animate();

  // Trigger gentle reveal facing the Royal Cobalt & Gold front face
  window.__spinTrophy = () => {
    rotY = -0.22;
    rotX = 0.06;
    velY = 0.025;
    resize();
  };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initTrophy);
} else {
  initTrophy();
}
