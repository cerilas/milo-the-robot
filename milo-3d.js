import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const MOOD_PRESETS = {
  happy: {
    primary: '#00E5B0',
    secondary: '#72F5D8',
    bgGlow: 'rgba(0, 229, 176, 0.14)',
    tr: 'Mutlu',
    en: 'Happy',
  },
  listening: {
    primary: '#5CE1FF',
    secondary: '#00E5B0',
    bgGlow: 'rgba(92, 225, 255, 0.16)',
    tr: 'Dinliyor',
    en: 'Listening',
  },
  thoughtful: {
    primary: '#B794F4',
    secondary: '#8B74FF',
    bgGlow: 'rgba(183, 148, 244, 0.14)',
    tr: 'Düşünüyor',
    en: 'Thinking',
  },
  surprised: {
    primary: '#FFB800',
    secondary: '#FFD166',
    bgGlow: 'rgba(255, 184, 0, 0.15)',
    tr: 'Şaşkın',
    en: 'Surprised',
  },
  sleeping: {
    primary: '#4A5D82',
    secondary: '#2B3A57',
    bgGlow: 'rgba(74, 93, 130, 0.10)',
    tr: 'Uyku Modu',
    en: 'Resting',
  },
};

const stageEl = document.getElementById('hero-3d-stage');
const canvasEl = document.getElementById('milo-3d-canvas');
const fallbackImgEl = document.getElementById('hero-3d-fallback');
const loadingEl = document.getElementById('hero-3d-loading');
const moodButtons = document.querySelectorAll('.hero-mood-btn');

let currentMood = 'happy';
let currentLang = localStorage.getItem('milo-lang') === 'en' ? 'en' : 'tr';

if (stageEl && canvasEl) {
  initMilo3D().catch((err) => {
    console.warn('[milo-3d] WebGL fallback triggered:', err);
    if (fallbackImgEl) fallbackImgEl.hidden = false;
    if (loadingEl) loadingEl.hidden = true;
    canvasEl.hidden = true;
  });
}

async function initMilo3D() {
  const width = stageEl.clientWidth || 960;
  const height = stageEl.clientHeight || 500;

  const renderer = new THREE.WebGLRenderer({
    canvas: canvasEl,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.24;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();

  // Soft studio environment map for crisp highlights on matte polymer & glass
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.78;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(30, width / height, 0.05, 50);
  const HERO_DIR = new THREE.Vector3(-0.78, 0.34, 0.52).normalize();
  const HERO_TARGET = new THREE.Vector3(0, 0.42, 0);
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function computeFitDistance(aspect) {
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const halfV = vFov / 2;
    const halfH = Math.atan(Math.tan(halfV) * Math.max(0.55, aspect));
    const distV = 1.02 / Math.sin(halfV);
    const distH = 1.26 / Math.sin(halfH);
    return Math.max(distV, distH);
  }

  const initialDist = computeFitDistance(width / height);
  camera.position.copy(HERO_TARGET).addScaledVector(HERO_DIR, initialDist);

  const controls = new OrbitControls(camera, canvasEl);
  controls.target.copy(HERO_TARGET);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.enableZoom = false; // Never hijack vertical page scroll
  controls.enablePan = false;
  controls.minPolarAngle = 0.25;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.rotateSpeed = 0.75;
  controls.autoRotate = !prefersReducedMotion;
  controls.autoRotateSpeed = 0.9;
  controls.update();

  // Studio 3-point + floor rim lighting
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
  keyLight.position.set(-3.2, 5.2, 2.8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 14;
  const d = 2.2;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x8ec5ff, 2.1);
  rimLight.position.set(3.5, 2.8, -2.5);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0xffffff, 0.85);
  fillLight.position.set(0.5, 1.5, 3.8);
  scene.add(fillLight);

  const screenBounceLight = new THREE.PointLight(0x00e5b0, 0.65, 3.5, 2);
  screenBounceLight.position.set(-1.1, 0.55, 0);
  scene.add(screenBounceLight);

  // Subtle floor shadow catcher
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 12),
    new THREE.ShadowMaterial({ opacity: 0.45 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.002;
  floor.receiveShadow = true;
  scene.add(floor);

  // Live OLED screen canvas mapped directly onto CAD iPhone display mesh
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 1024;
  screenCanvas.height = 424;
  const sCtx = screenCanvas.getContext('2d');

  const screenTexture = new THREE.CanvasTexture(screenCanvas);
  screenTexture.colorSpace = THREE.SRGBColorSpace;
  screenTexture.wrapS = THREE.RepeatWrapping;
  screenTexture.repeat.x = -1;
  screenTexture.offset.x = 1;
  screenTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();

  let blinkAmount = 0;
  let nextBlinkAt = performance.now() + 2600;
  let cursorTargetX = 0;
  let cursorTargetY = 0;
  let gazeX = 0;
  let gazeY = 0;
  let isUserDragging = false;
  let resumeAutoRotateTimer = null;

  controls.addEventListener('start', () => {
    isUserDragging = true;
    controls.autoRotate = false;
    clearTimeout(resumeAutoRotateTimer);
    stageEl.classList.add('is-dragging');
  });
  controls.addEventListener('end', () => {
    isUserDragging = false;
    stageEl.classList.remove('is-dragging');
    clearTimeout(resumeAutoRotateTimer);
    if (!prefersReducedMotion) {
      resumeAutoRotateTimer = setTimeout(() => {
        controls.autoRotate = true;
      }, 2600);
    }
  });

  window.addEventListener(
    'mousemove',
    (e) => {
      const rect = stageEl.getBoundingClientRect();
      const nx = ((e.clientX - (rect.left + rect.width / 2)) / (window.innerWidth * 0.5));
      const ny = ((e.clientY - (rect.top + rect.height / 2)) / (window.innerHeight * 0.5));
      cursorTargetX = Math.max(-1, Math.min(1, nx));
      cursorTargetY = Math.max(-1, Math.min(1, ny));
    },
    { passive: true }
  );

  function drawScreenFace(now) {
    const mood = MOOD_PRESETS[currentMood] || MOOD_PRESETS.happy;
    const w = screenCanvas.width;
    const h = screenCanvas.height;

    // Deep pitch OLED canvas
    sCtx.fillStyle = '#030407';
    sCtx.fillRect(0, 0, w, h);

    // Subtle radial ambient glow behind eyes
    const rad = sCtx.createRadialGradient(w * 0.5, h * 0.46, 24, w * 0.5, h * 0.46, w * 0.46);
    rad.addColorStop(0, mood.bgGlow);
    rad.addColorStop(1, 'rgba(3, 4, 7, 0)');
    sCtx.fillStyle = rad;
    sCtx.fillRect(0, 0, w, h);

    // Subtle Dynamic Island & minimal corner mood indicator
    sCtx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    sCtx.beginPath();
    sCtx.roundRect(w * 0.44, 16, w * 0.12, 16, 8);
    sCtx.fill();

    // Minimalist status dot top-left
    sCtx.fillStyle = mood.primary;
    sCtx.beginPath();
    sCtx.arc(46, 26, 5, 0, Math.PI * 2);
    sCtx.fill();

    sCtx.fillStyle = 'rgba(245, 245, 247, 0.65)';
    sCtx.font = '500 18px Inter, -apple-system, sans-serif';
    sCtx.textBaseline = 'middle';
    const label = mood[currentLang] || mood.tr;
    sCtx.fillText(label.toUpperCase(), 62, 27);

    // Eye & expression geometry
    const gx = gazeX * 26;
    const gy = gazeY * 14;
    const cx = w * 0.5 + gx;
    const cy = h * 0.44 + gy;
    const eyeGap = 128;

    const grad = sCtx.createLinearGradient(cx - 180, cy - 80, cx + 180, cy + 80);
    grad.addColorStop(0, mood.primary);
    grad.addColorStop(1, mood.secondary);

    sCtx.save();
    sCtx.shadowColor = mood.primary;
    sCtx.shadowBlur = currentMood === 'sleeping' ? 8 : 26;
    sCtx.fillStyle = grad;
    sCtx.strokeStyle = grad;

    if (currentMood === 'sleeping') {
      // Relaxed sleeping crescent arcs
      sCtx.lineWidth = 10;
      sCtx.lineCap = 'round';
      for (const dir of [-1, 1]) {
        const ex = cx + dir * eyeGap;
        sCtx.beginPath();
        sCtx.arc(ex, cy + 12, 54, Math.PI * 0.15, Math.PI * 0.85, false);
        sCtx.stroke();
      }
    } else {
      let eyeW = 144;
      let eyeH = 88;
      let eyeRadius = 40;
      if (currentMood === 'surprised') {
        eyeW = 112;
        eyeH = 112;
        eyeRadius = 56;
      } else if (currentMood === 'thoughtful') {
        eyeH = 74;
        eyeRadius = 34;
      }

      const scaleY = Math.max(0.08, 1 - blinkAmount * 0.92);
      const drawH = eyeH * scaleY;

      for (const dir of [-1, 1]) {
        const ex = cx + dir * eyeGap;
        const offsetY = currentMood === 'thoughtful' && dir === 1 ? -10 : 0;
        sCtx.beginPath();
        sCtx.roundRect(ex - eyeW / 2, cy - drawH / 2 + offsetY, eyeW, drawH, Math.min(eyeRadius, drawH / 2));
        sCtx.fill();

        // Subtle inner iris sheen
        if (scaleY > 0.4) {
          sCtx.fillStyle = 'rgba(255, 255, 255, 0.22)';
          sCtx.beginPath();
          sCtx.ellipse(ex - eyeW * 0.14 + gazeX * 6, cy - drawH * 0.16 + offsetY + gazeY * 4, 16, 9, -0.25, 0, Math.PI * 2);
          sCtx.fill();
          sCtx.fillStyle = grad;
        }
      }
    }

    // Soft smooth rounded mouth
    const my = h * 0.72 + gy * 0.65;
    sCtx.lineCap = 'round';
    sCtx.lineJoin = 'round';

    if (currentMood === 'listening') {
      // Soft pulsing voice bars
      const bars = 5;
      const barGap = 24;
      const startX = cx - ((bars - 1) * barGap) / 2;
      for (let i = 0; i < bars; i++) {
        const wave = 0.5 + 0.5 * Math.sin(now * 0.008 + i * 0.9);
        const bh = 16 + wave * 32;
        sCtx.beginPath();
        sCtx.roundRect(startX + i * barGap - 5, my - bh / 2, 10, bh, 5);
        sCtx.fill();
      }
    } else if (currentMood === 'surprised') {
      sCtx.lineWidth = 10;
      sCtx.beginPath();
      sCtx.arc(cx, my + 2, 18, 0, Math.PI * 2);
      sCtx.stroke();
    } else if (currentMood === 'thoughtful') {
      sCtx.lineWidth = 10;
      sCtx.beginPath();
      sCtx.moveTo(cx - 28, my + 2);
      sCtx.quadraticCurveTo(cx + 2, my + 6, cx + 30, my - 3);
      sCtx.stroke();
    } else if (currentMood === 'sleeping') {
      sCtx.lineWidth = 8;
      sCtx.beginPath();
      sCtx.moveTo(cx - 18, my + 2);
      sCtx.quadraticCurveTo(cx, my + 6, cx + 18, my + 2);
      sCtx.stroke();
    } else {
      // Soft friendly smile
      sCtx.lineWidth = 11;
      sCtx.beginPath();
      sCtx.moveTo(cx - 52, my - 8);
      sCtx.quadraticCurveTo(cx, my + 26, cx + 52, my - 8);
      sCtx.stroke();
    }

    sCtx.restore();
    screenTexture.needsUpdate = true;
  }

  // Load Draco-compressed GLB
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('/vendor/three/jsm/libs/draco/gltf/');

  const loader = new GLTFLoader();
  loader.setDRACOLoader(dracoLoader);

  const gltf = await loader.loadAsync('/assets/models/milo-robot.glb');
  const rootModel = gltf.scene;

  // Center & scale model to clean normalized studio coordinates
  const box = new THREE.Box3().setFromObject(rootModel);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  const scaleFactor = 2.35 / maxDim;

  const robotPivot = new THREE.Group();
  rootModel.position.set(-center.x, -box.min.y, -center.z);
  rootModel.scale.setScalar(scaleFactor);
  robotPivot.position.set(0, 0, 0);
  robotPivot.add(rootModel);

  // Find phone screen mesh deterministically (~0.065m x ~0.158m in original CAD space, <200 verts)
  let screenMesh = null;
  rootModel.traverse((child) => {
    if (!child.isMesh) return;
    child.castShadow = true;
    child.receiveShadow = true;

    const posAttr = child.geometry?.attributes?.position;
    if (!posAttr) return;
    child.geometry.computeBoundingBox();
    const bb = child.geometry.boundingBox;
    const dims = new THREE.Vector3();
    bb.getSize(dims);

    // Original screen mesh dims: ~0.037 x ~0.065 x ~0.158
    if (
      posAttr.count < 250 &&
      child.geometry.attributes.uv &&
      dims.z > 0.13 &&
      dims.y > 0.05 &&
      dims.x < 0.05
    ) {
      screenMesh = child;
    }
  });

  if (screenMesh) {
    screenMesh.castShadow = false;
    screenMesh.material = new THREE.MeshPhysicalMaterial({
      map: screenTexture,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: screenTexture,
      emissiveIntensity: 1.28,
      roughness: 0.22,
      metalness: 0.0,
      clearcoat: 0.28,
      clearcoatRoughness: 0.16,
      reflectivity: 0.45,
    });
  }

  scene.add(robotPivot);
  if (loadingEl) loadingEl.hidden = true;

  function applyMood(moodKey) {
    if (!MOOD_PRESETS[moodKey]) return;
    currentMood = moodKey;
    const preset = MOOD_PRESETS[moodKey];
    screenBounceLight.color.set(preset.primary);
    screenBounceLight.intensity = moodKey === 'sleeping' ? 0.2 : 0.72;

    moodButtons.forEach((btn) => {
      const active = btn.dataset.mood === moodKey;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  moodButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyMood(btn.dataset.mood);
    });
  });

  window.Milo3D = {
    setMood: applyMood,
    setLang(lang) {
      currentLang = lang === 'en' ? 'en' : 'tr';
      moodButtons.forEach((btn) => {
        const preset = MOOD_PRESETS[btn.dataset.mood];
        if (preset) btn.textContent = preset[currentLang];
      });
    },
  };
  window.Milo3D.setLang(currentLang);
  applyMood('happy');

  // Responsive resize
  const ro = new ResizeObserver(() => {
    const w = stageEl.clientWidth;
    const h = stageEl.clientHeight;
    if (!w || !h) return;
    const newAspect = w / h;
    camera.aspect = newAspect;
    camera.updateProjectionMatrix();
    if (!isUserDragging) {
      const currentDir = camera.position.clone().sub(controls.target).normalize();
      const targetDist = computeFitDistance(newAspect);
      camera.position.copy(controls.target).addScaledVector(currentDir, targetDist);
      controls.update();
    }
    renderer.setSize(w, h, false);
  });
  ro.observe(stageEl);

  // Animation loop
  function animate(now) {
    requestAnimationFrame(animate);

    // Natural eye blink
    if (now >= nextBlinkAt) {
      const elapsed = now - nextBlinkAt;
      if (elapsed < 130) {
        blinkAmount = Math.sin((elapsed / 130) * Math.PI);
      } else {
        blinkAmount = 0;
        nextBlinkAt = now + 2800 + Math.random() * 2400;
      }
    }

    // Smooth eye gaze toward cursor
    if (currentMood === 'sleeping') {
      gazeX += (0 - gazeX) * 0.08;
      gazeY += (0 - gazeY) * 0.08;
    } else {
      gazeX += (cursorTargetX - gazeX) * 0.12;
      gazeY += (cursorTargetY - gazeY) * 0.12;
    }

    drawScreenFace(now);
    controls.update();
    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
}
