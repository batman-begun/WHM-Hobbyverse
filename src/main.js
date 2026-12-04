import * as THREE from 'three';
import { registerSW } from 'virtual:pwa-register';
import { BLUEPRINTS, buildBlueprint } from './blueprints.js';
import { MAX_BACKUP_BYTES, PART_IDS, PROTOTYPE_ID, parseProject, projectKey } from './project.js';
import './style.css';

const LAST_BLUEPRINT = 'hobbyverse-active-blueprint';
const TEXTURE_RESOLUTION = 512;

const canvas = document.querySelector('#scene');
const canvasWrap = document.querySelector('#canvas-wrap');
const saveStatus = document.querySelector('#save-status');
const saveDot = document.querySelector('#save-dot');
const connectionStatus = document.querySelector('#connection-status');
const paintButton = document.querySelector('#paint-mode');
const orbitButton = document.querySelector('#orbit-mode');
const modeHint = document.querySelector('#mode-hint');
const sizeInput = document.querySelector('#brush-size');
const opacityInput = document.querySelector('#brush-opacity');
const sizeOutput = document.querySelector('#size-output');
const opacityOutput = document.querySelector('#opacity-output');
const importInput = document.querySelector('#import-file');
const installButton = document.querySelector('#install-button');
const gestureToast = document.querySelector('#gesture-toast');
const stageGestureLeft = document.querySelector('#stage-gesture-left');
const stageGestureRight = document.querySelector('#stage-gesture-right');

let selectedColor = '#d8a35c';
let brushSize = Number(sizeInput.value);
let brushOpacity = Number(opacityInput.value);
let interactionMode = 'paint';
let deferredInstallPrompt = null;
let saveTimer = null;
let toastTimer = null;

const isAppleTouchDevice = /iPhone|iPad|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandaloneApp = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

const dirtyFaces = new Set();
const facesByKey = new Map();
let faceTextures = {};
let projectId;
let blueprintId;
let assembly;
let restoring = true;
const pointerPositions = new Map();
const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
const cameraTarget = new THREE.Vector3(0, 0.95, 0);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#c8cdc7');
scene.fog = new THREE.Fog('#c8cdc7', 12, 24);

const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
let cameraRadius = 8.2;
let cameraPolar = 1.18;
let cameraAzimuth = 0.62;

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.22;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

scene.add(new THREE.HemisphereLight('#f5f4eb', '#747c75', 2.0));

const keyLight = new THREE.DirectionalLight('#fff4da', 3.1);
keyLight.position.set(-4, 8, 5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.left = -6;
keyLight.shadow.camera.right = 6;
keyLight.shadow.camera.top = 6;
keyLight.shadow.camera.bottom = -6;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight('#dce7df', 1.25);
rimLight.position.set(4, 4, -5);
scene.add(rimLight);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.MeshStandardMaterial({ color: '#b9c0b8', roughness: 0.92 })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = 0.02;
floor.receiveShadow = true;
scene.add(floor);

const groundCircle = new THREE.Mesh(
  new THREE.CircleGeometry(3.55, 72),
  new THREE.MeshBasicMaterial({ color: '#d4d8d1', transparent: true, opacity: 0.9 })
);
groundCircle.rotation.x = -Math.PI / 2;
groundCircle.position.y = 0.03;
scene.add(groundCircle);

const model = new THREE.Group();
scene.add(model);

function makeMaterial(color, roughness = 0.76, metalness = 0.04) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function addPaintableBox(parent, partId, width, height, depth, options = {}) {
  const group = new THREE.Group();
  group.name = partId;
  group.position.set(...(options.position || [0, 0, 0]));
  if (options.rotation) group.rotation.set(...options.rotation);

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    makeMaterial(options.color || '#626b5d', options.roughness ?? 0.78, options.metalness ?? 0.02)
  );
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const epsilon = 0.004;
  const faceDefinitions = [
    { id: 'front', width, height, position: [0, 0, depth / 2 + epsilon], rotation: [0, 0, 0] },
    { id: 'rear', width, height, position: [0, 0, -depth / 2 - epsilon], rotation: [0, Math.PI, 0] },
    { id: 'top', width, height: depth, position: [0, height / 2 + epsilon, 0], rotation: [-Math.PI / 2, 0, 0] },
    { id: 'bottom', width, height: depth, position: [0, -height / 2 - epsilon, 0], rotation: [Math.PI / 2, 0, 0] },
    { id: 'right', width: depth, height, position: [width / 2 + epsilon, 0, 0], rotation: [0, Math.PI / 2, 0] },
    { id: 'left', width: depth, height, position: [-width / 2 - epsilon, 0, 0], rotation: [0, -Math.PI / 2, 0] }
  ];

  for (const face of faceDefinitions) {
    const overlay = addPaintSurface(group, partId, face.id,
      new THREE.PlaneGeometry(face.width, face.height), face.width, face.height);
    overlay.position.set(...face.position);
    overlay.rotation.set(...face.rotation);
  }

  parent.add(group);
  return group;
}


function addPaintSurface(parent, partId, faceId, geometry, width, height) {
  const paintCanvas = document.createElement('canvas');
  paintCanvas.width = TEXTURE_RESOLUTION;
  paintCanvas.height = TEXTURE_RESOLUTION;
  const context = paintCanvas.getContext('2d', { alpha: true, willReadFrequently: true });
  const texture = new THREE.CanvasTexture(paintCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const overlay = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    toneMapped: false
  }));
  overlay.renderOrder = 2;
  const key = `${partId}:${faceId}`;
  const surface = { key, canvas: paintCanvas, context, texture, width, height };
  overlay.userData.paintSurface = surface;
  facesByKey.set(key, surface);
  parent.add(overlay);
  return overlay;
}

function updateCamera() {
  const spherical = new THREE.Spherical(cameraRadius, cameraPolar, cameraAzimuth);
  camera.position.copy(cameraTarget).add(new THREE.Vector3().setFromSpherical(spherical));
  camera.lookAt(cameraTarget);
  camera.updateMatrixWorld();
}

updateCamera();

function resizeRenderer() {
  const bounds = canvasWrap.getBoundingClientRect();
  const width = Math.max(1, Math.round(bounds.width));
  const height = Math.max(1, Math.round(bounds.height));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  const halfVerticalFov = Math.atan(Math.tan(THREE.MathUtils.degToRad(18)) * 1.18 / camera.aspect);
  camera.fov = Math.max(36, THREE.MathUtils.radToDeg(halfVerticalFov * 2));
  camera.updateProjectionMatrix();
}

const resizeObserver = new ResizeObserver(resizeRenderer);
resizeObserver.observe(canvasWrap);
window.addEventListener('resize', resizeRenderer, { passive: true });
resizeRenderer();

function render() {
  if (!document.hidden) renderer.render(scene, camera);
  requestAnimationFrame(render);
}

requestAnimationFrame(render);

function setSaveStatus(message, state = 'saved') {
  saveStatus.textContent = message;
  saveDot.classList.toggle('is-saving', state === 'saving');
  saveDot.classList.toggle('has-error', state === 'error');
}

function showGestureToast(message) {
  gestureToast.textContent = message;
  gestureToast.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => gestureToast.classList.remove('is-visible'), 3600);
}

const blueprintSelect = document.querySelector('#blueprint');
const partsFieldset = document.querySelector('#assembly-parts');
const turretInput = document.querySelector('#turret-yaw');
const barrelInput = document.querySelector('#barrel-pitch');
const techniqueInput = document.querySelector('#paint-technique');
const partLabels = { tracks: 'Cụm xích', 'upper-hull': 'Thân trên', turret: 'Tháp pháo', barrel: 'Nòng' };
const undoButton = document.querySelector('#undo-stroke');
const redoButton = document.querySelector('#redo-stroke');
const undoStack = [];
const redoStack = [];
const historyLimit = 12 * 1024 * 1024;
let pendingSave = false;
let recoveryFailed = false;
let raycastMeshes = [];
let strokeBefore = new Map();

function projectSnapshot() {
  const textures = { ...faceTextures };
  for (const key of dirtyFaces) {
    const face = facesByKey.get(key);
    if (face.hasPaint) textures[key] = face.canvas.toDataURL('image/png');
    else delete textures[key];
  }
  return {
    schemaVersion: 2,
    blueprintVersion: 1,
    projectId,
    blueprintId,
    modifiedAt: new Date().toISOString(),
    parts: Object.fromEntries(Object.entries(assembly.parts).map(([id, part]) => [id, part.visible])),
    turretYaw: Number(turretInput.value),
    barrelPitch: Number(barrelInput.value),
    faceTextures: textures
  };
}

function writeProject() {
  window.clearTimeout(saveTimer);
  if (restoring || recoveryFailed || !pendingSave) return !recoveryFailed;
  if (strokeBefore.size) {
    saveTimer = window.setTimeout(writeProject, 220);
    return false;
  }
  try {
    const snapshot = projectSnapshot();
    localStorage.setItem(projectKey(blueprintId), JSON.stringify(snapshot));
    faceTextures = snapshot.faceTextures;
    dirtyFaces.clear();
    pendingSave = false;
    setSaveStatus('Đã lưu trên thiết bị');
    return true;
  } catch {
    setSaveStatus('Không lưu được · hãy xuất bản sao', 'error');
    return false;
  }
}

function scheduleSave() {
  pendingSave = true;
  setSaveStatus('Có thay đổi chưa lưu', 'saving');
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(writeProject, 220);
}

function readPaintImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      if (image.naturalWidth === TEXTURE_RESOLUTION && image.naturalHeight === TEXTURE_RESOLUTION) {
        resolve(image);
      } else {
        reject(new Error('Wrong texture dimensions'));
      }
    };
    image.onerror = () => reject(new Error('Unreadable texture'));
    image.src = url;
  });
}

async function decodeProject(project) {
  const decoded = await Promise.all(Object.entries(project.faceTextures).map(async ([key, url]) => (
    [key, await readPaintImage(url)]
  )));
  return new Map(decoded);
}

function updatePose() {
  assembly.turret.rotation.y = THREE.MathUtils.degToRad(Number(turretInput.value));
  assembly.barrel.rotation.x = -THREE.MathUtils.degToRad(Number(barrelInput.value));
  document.querySelector('#turret-angle').value = `${turretInput.value}°`;
  document.querySelector('#barrel-angle').value = `${barrelInput.value}°`;
}

function updateAssemblyControls() {
  const { parts } = assembly;
  const assembled = Object.values(parts).filter((part) => part.visible).length;
  const status = document.querySelector('#assembly-status');
  document.querySelector('#assembly-panel').hidden = blueprintId === PROTOTYPE_ID;
  status.textContent = blueprintId === PROTOTYPE_ID ? '' : `Đã lắp ${assembled}/${PART_IDS.length} cụm`;
  for (const checkbox of partsFieldset.querySelectorAll('input')) {
    const id = checkbox.value;
    checkbox.checked = Boolean(parts[id]?.visible);
    checkbox.disabled = restoring || !parts[id]
      || (id === 'turret' && !parts['upper-hull'].visible)
      || (id === 'barrel' && !parts.turret.visible);
  }
  turretInput.disabled = restoring || !parts.turret?.visible;
  barrelInput.disabled = restoring || !parts.barrel?.visible;
}

for (const id of PART_IDS) {
  const label = document.createElement('label');
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.value = id;
  label.append(checkbox, partLabels[id]);
  partsFieldset.append(label);
  checkbox.addEventListener('change', () => {
    finishStroke();
    assembly.parts[id].visible = checkbox.checked;
    // Detach dependent pieces without disposing their surfaces or paint.
    if (!checkbox.checked && id === 'upper-hull') assembly.parts.turret.visible = false;
    if (!checkbox.checked && (id === 'upper-hull' || id === 'turret')) assembly.parts.barrel.visible = false;
    updateAssemblyControls();
    scheduleSave();
  });
}

for (const control of [turretInput, barrelInput]) {
  control.addEventListener('input', () => {
    updatePose();
    scheduleSave();
  });
}

function disposeModel() {
  const resources = new Set();
  model.traverse((object) => {
    if (!object.isMesh) return;
    resources.add(object.geometry);
    resources.add(object.material);
    if (object.material.map) resources.add(object.material.map);
  });
  for (const resource of resources) resource.dispose();
  model.clear();
  facesByKey.clear();
}

async function openBlueprint(id) {
  restoring = true;
  blueprintSelect.disabled = true;
  pendingSave = false;
  recoveryFailed = false;
  dirtyFaces.clear();
  faceTextures = {};
  undoStack.length = 0;
  redoStack.length = 0;
  strokeBefore.clear();
  updateHistoryControls();
  disposeModel();
  blueprintId = id;
  projectId = globalThis.crypto?.randomUUID?.() || `project-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const spec = BLUEPRINTS[id];
  document.querySelector('#assembly-panel').open = id !== PROTOTYPE_ID;
  blueprintSelect.value = id;
  for (const target of ['#model-title', '#model-caption', '#project-title']) document.querySelector(target).textContent = spec.title;
  document.querySelector('#model-reference').textContent = spec.subtitle;
  assembly = buildBlueprint(id, { model, makeMaterial, addPaintableBox, addPaintSurface });
  updateAssemblyControls();
  raycastMeshes = [];
  model.traverse((object) => { if (object.isMesh) raycastMeshes.push(object); });
  raycastMeshes.push(floor);
  turretInput.value = '0';
  barrelInput.value = '0';
  updatePose();

  try {
    const raw = localStorage.getItem(projectKey(id));
    if (!raw) {
      setSaveStatus('Project local mới');
      return;
    }
    const project = parseProject(JSON.parse(raw));
    if (project.blueprintId !== id) throw new Error('Project belongs to another blueprint');
    const images = await decodeProject(project);
    for (const [key, image] of images) {
      const face = facesByKey.get(key);
      if (!face) continue;
      face.context.drawImage(image, 0, 0);
      face.hasPaint = true;
      face.texture.needsUpdate = true;
    }
    projectId = project.projectId;
    faceTextures = project.faceTextures;
    for (const [key, attached] of Object.entries(project.parts)) assembly.parts[key].visible = attached;
    turretInput.value = project.turretYaw;
    barrelInput.value = project.barrelPitch;
    updatePose();
    setSaveStatus('Project đã khôi phục');
  } catch {
    // Preserve a bad or inaccessible original save until an explicit import.
    recoveryFailed = true;
    setSaveStatus('Không mở được bản lưu · thay đổi chỉ giữ trong phiên', 'error');
  } finally {
    restoring = false;
    blueprintSelect.disabled = false;
    updateAssemblyControls();
  }
}

function rememberBlueprint(id) {
  try { localStorage.setItem(LAST_BLUEPRINT, id); } catch { /* Storage may be unavailable. */ }
}

blueprintSelect.addEventListener('change', async () => {
  finishStroke();
  const selected = blueprintSelect.value;
  if (pendingSave && !writeProject()
    && !window.confirm('Project chưa lưu được. Rời mẫu này sẽ mất thay đổi trong phiên. Vẫn đổi mẫu?')) {
    blueprintSelect.value = blueprintId;
    return;
  }
  await openBlueprint(selected);
  rememberBlueprint(selected);
});

window.addEventListener('pagehide', () => {
  finishStroke();
  writeProject();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') writeProject();
});

function setInteractionMode(mode) {
  interactionMode = mode;
  const painting = mode === 'paint';
  paintButton.classList.toggle('is-active', painting);
  orbitButton.classList.toggle('is-active', !painting);
  paintButton.setAttribute('aria-pressed', String(painting));
  orbitButton.setAttribute('aria-pressed', String(!painting));
  canvas.classList.toggle('is-paint-mode', painting);
  canvas.classList.toggle('is-orbit-mode', !painting);
  modeHint.textContent = painting
    ? 'Chạm và kéo trên mô hình để sơn. Dùng hai ngón để đổi góc nhìn.'
    : 'Kéo để xoay mô hình. Dùng hai ngón hoặc cuộn chuột để zoom.';
  stageGestureLeft.textContent = painting ? 'ONE FINGER TO PAINT' : 'ONE FINGER TO ORBIT';
  stageGestureRight.textContent = painting ? 'TWO FINGERS TO ORBIT / ZOOM' : 'SCROLL OR PINCH TO ZOOM';
}

paintButton.addEventListener('click', () => setInteractionMode('paint'));
orbitButton.addEventListener('click', () => setInteractionMode('orbit'));

document.querySelectorAll('.swatch').forEach((button) => {
  button.addEventListener('click', () => {
    selectedColor = button.dataset.color;
    document.querySelectorAll('.swatch').forEach((swatch) => {
      const selected = swatch === button;
      swatch.classList.toggle('is-selected', selected);
      swatch.setAttribute('aria-pressed', String(selected));
    });
    document.querySelector('#selected-color-dot').style.backgroundColor = selectedColor;
    document.querySelector('#selected-color-code').textContent = selectedColor.toUpperCase();
    document.querySelector('#selected-color-name').textContent = button.getAttribute('aria-label').toUpperCase();
    document.querySelector('#custom-color').value = selectedColor;
  });
});

document.querySelector('#custom-color').addEventListener('input', (event) => {
  selectedColor = event.target.value;
  document.querySelectorAll('.swatch').forEach((swatch) => {
    swatch.classList.remove('is-selected');
    swatch.setAttribute('aria-pressed', 'false');
  });
  document.querySelector('#selected-color-dot').style.backgroundColor = selectedColor;
  document.querySelector('#selected-color-code').textContent = selectedColor.toUpperCase();
  document.querySelector('#selected-color-name').textContent = 'MÀU TÙY CHỌN';
});

sizeInput.addEventListener('input', (event) => {
  brushSize = Number(event.target.value);
  sizeOutput.value = brushSize.toFixed(2);
  sizeOutput.textContent = brushSize.toFixed(2);
});

opacityInput.addEventListener('input', (event) => {
  brushOpacity = Number(event.target.value);
  const percent = `${Math.round(brushOpacity * 100)}%`;
  opacityOutput.value = percent;
  opacityOutput.textContent = percent;
});

function surfaceHit(event) {
  const bounds = canvas.getBoundingClientRect();
  pointerNdc.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
  pointerNdc.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
  raycaster.setFromCamera(pointerNdc, camera);
  model.updateMatrixWorld(true);
  const visibleMeshes = raycastMeshes.filter((mesh) => {
    for (let object = mesh; object; object = object.parent) {
      if (!object.visible) return false;
    }
    return true;
  });
  const closest = raycaster.intersectObjects(visibleMeshes, false)[0];
  return closest?.object.userData.paintSurface ? closest : null;
}

function captureFace(face) {
  return face.hasPaint ? face.context.getImageData(0, 0, face.canvas.width, face.canvas.height) : null;
}

function restoreFace(face, image) {
  if (image) face.context.putImageData(image, 0, 0);
  else face.context.clearRect(0, 0, face.canvas.width, face.canvas.height);
  face.hasPaint = Boolean(image);
  face.texture.needsUpdate = true;
}

function updateHistoryControls() {
  undoButton.disabled = undoStack.length === 0;
  redoButton.disabled = redoStack.length === 0;
}

function swapHistory(source, destination) {
  if (pointerPositions.size || restoring || !source.length) return;
  const reverse = new Map();
  for (const [face, entry] of source.pop()) {
    reverse.set(face, { image: captureFace(face) });
    restoreFace(face, entry.image);
    dirtyFaces.add(face.key);
  }
  destination.push(reverse);
  updateHistoryControls();
  scheduleSave();
}

undoButton.addEventListener('click', () => swapHistory(undoStack, redoStack));
redoButton.addEventListener('click', () => swapHistory(redoStack, undoStack));

function dab(surface, x, y, rx, ry) {
  const context = surface.context;
  const wash = techniqueInput.value === 'wash';
  const edge = Math.min(x, y, surface.canvas.width - x, surface.canvas.height - y);
  const pooling = 1 - THREE.MathUtils.smoothstep(edge, 0, 60);
  context.globalAlpha = brushOpacity * (wash ? 0.06 + 0.32 * pooling : 1);
  context.fillStyle = selectedColor;
  context.beginPath();
  context.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = 1;
  surface.hasPaint = true;
  surface.texture.needsUpdate = true;
  dirtyFaces.add(surface.key);
}

let activeStroke = null;

function paintAt(event) {
  const hit = surfaceHit(event);
  if (!hit?.uv) {
    activeStroke = null;
    return;
  }
  const surface = hit.object.userData.paintSurface;
  if (!strokeBefore.has(surface)) {
    strokeBefore.set(surface, { image: captureFace(surface), dirty: dirtyFaces.has(surface.key) });
  }
  const { width, height } = surface.canvas;
  const x = hit.uv.x * width;
  const y = (1 - hit.uv.y) * height;
  const rx = Math.max(1, (brushSize / surface.width) * width * 0.5);
  const ry = Math.max(1, (brushSize / surface.height) * height * 0.5);
  if (activeStroke?.surface === surface) {
    const dx = x - activeStroke.x;
    const dy = y - activeStroke.y;
    const distance = Math.hypot(dx / rx, dy / ry);
    const steps = Math.min(180, Math.ceil(distance / 0.4));
    for (let i = 1; i <= steps; i += 1) {
      dab(surface, activeStroke.x + dx * i / steps, activeStroke.y + dy * i / steps, rx, ry);
    }
  } else {
    dab(surface, x, y, rx, ry);
  }
  activeStroke = { surface, x, y };
}

function finishStroke() {
  activeStroke = null;
  if (!strokeBefore.size) return;
  undoStack.push(strokeBefore);
  strokeBefore = new Map();
  redoStack.length = 0;
  let bytes = 0;
  let first = undoStack.length - 1;
  for (; first >= 0; first -= 1) {
    for (const [face] of undoStack[first]) bytes += face.canvas.width * face.canvas.height * 4;
    if (bytes > historyLimit && first < undoStack.length - 1) break;
  }
  undoStack.splice(0, Math.max(0, first + 1));
  updateHistoryControls();
  scheduleSave();
}

function cancelStroke() {
  for (const [face, entry] of strokeBefore) {
    restoreFace(face, entry.image);
    if (!entry.dirty) dirtyFaces.delete(face.key);
  }
  strokeBefore.clear();
  activeStroke = null;
}

function pointerPoint(pointer) {
  return { x: pointer.clientX, y: pointer.clientY };
}

function multiPointState() {
  const points = [...pointerPositions.values()];
  if (points.length < 2) return null;
  const first = points[0];
  const second = points[1];
  return {
    center: { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 },
    distance: Math.max(1, Math.hypot(second.x - first.x, second.y - first.y))
  };
}

let gesture = 'idle';
let previousPointer = null;
let previousMulti = null;
let touchSeed = null;

canvas.addEventListener('pointerdown', (event) => {
  if (restoring || (event.pointerType === 'mouse' && event.button !== 0)) return;
  event.preventDefault();
  canvas.setPointerCapture(event.pointerId);
  pointerPositions.set(event.pointerId, pointerPoint(event));

  if (pointerPositions.size === 1) {
    if (interactionMode === 'paint') {
      gesture = 'paint';
      if (event.pointerType === 'touch') touchSeed = pointerPoint(event);
      else paintAt(event);
    } else {
      gesture = 'orbit';
      previousPointer = pointerPoint(event);
    }
  } else if (pointerPositions.size === 2) {
    cancelStroke();
    touchSeed = null;
    gesture = 'multi';
    previousMulti = multiPointState();
  }
}, { passive: false });

canvas.addEventListener('pointermove', (event) => {
  if (!pointerPositions.has(event.pointerId)) return;
  event.preventDefault();
  pointerPositions.set(event.pointerId, pointerPoint(event));

  if (pointerPositions.size >= 2) {
    if (gesture !== 'multi') {
      cancelStroke();
      touchSeed = null;
      gesture = 'multi';
      previousMulti = multiPointState();
      return;
    }

    const nextMulti = multiPointState();
    if (!nextMulti || !previousMulti) return;
    const deltaX = nextMulti.center.x - previousMulti.center.x;
    const deltaY = nextMulti.center.y - previousMulti.center.y;
    cameraAzimuth -= deltaX * 0.007;
    cameraPolar = THREE.MathUtils.clamp(cameraPolar - deltaY * 0.006, 0.38, 1.51);
    cameraRadius = THREE.MathUtils.clamp(cameraRadius * (previousMulti.distance / nextMulti.distance), 4.2, 14);
    previousMulti = nextMulti;
    updateCamera();
    return;
  }

  if (gesture === 'paint') {
    if (touchSeed) {
      if (Math.hypot(event.clientX - touchSeed.x, event.clientY - touchSeed.y) < 3) return;
      paintAt({ clientX: touchSeed.x, clientY: touchSeed.y });
      touchSeed = null;
    }
    paintAt(event);
  } else if (gesture === 'orbit') {
    const point = pointerPoint(event);
    const deltaX = point.x - previousPointer.x;
    const deltaY = point.y - previousPointer.y;
    cameraAzimuth -= deltaX * 0.008;
    cameraPolar = THREE.MathUtils.clamp(cameraPolar - deltaY * 0.007, 0.38, 1.51);
    previousPointer = point;
    updateCamera();
  }
}, { passive: false });

function releasePointer(event) {
  if (!pointerPositions.has(event.pointerId)) return;
  if (gesture === 'paint' && pointerPositions.size === 1) {
    if (touchSeed && event.type === 'pointerup') paintAt(event);
    touchSeed = null;
    finishStroke();
  }
  pointerPositions.delete(event.pointerId);
  if (pointerPositions.size === 0) {
    gesture = 'idle';
    previousPointer = null;
    previousMulti = null;
  } else if (pointerPositions.size === 1) {
    gesture = 'orbit';
    previousPointer = [...pointerPositions.values()][0];
    previousMulti = null;
  } else {
    previousMulti = multiPointState();
  }
}

canvas.addEventListener('pointerup', releasePointer);
function cancelPointer(event) {
  if (!pointerPositions.has(event.pointerId)) return;
  cancelStroke();
  touchSeed = null;
  releasePointer(event);
}
canvas.addEventListener('pointercancel', cancelPointer);
canvas.addEventListener('lostpointercapture', cancelPointer);

canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  cameraRadius = THREE.MathUtils.clamp(cameraRadius * Math.exp(event.deltaY * 0.0011), 4.2, 14);
  updateCamera();
}, { passive: false });

document.querySelector('#export-project').addEventListener('click', () => {
  if (restoring) return;
  finishStroke();
  const project = projectSnapshot();
  const blob = new Blob([JSON.stringify(project)], { type: 'application/json' });
  if (blob.size > MAX_BACKUP_BYTES) {
    setSaveStatus('Bản sao vượt giới hạn 8 MB', 'error');
    return;
  }
  writeProject();
  const downloadUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = downloadUrl;
  anchor.download = `hobbyverse-${blueprintId}.json`;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
});

document.querySelector('#import-project').addEventListener('click', () => {
  if (!restoring) importInput.click();
});

importInput.addEventListener('change', async (event) => {
  const file = event.target.files?.[0];
  if (!file || restoring) return;
  try {
    if (file.size > MAX_BACKUP_BYTES) throw new Error('Project file is too large');
    const imported = parseProject(JSON.parse(await file.text()));
    await decodeProject(imported);
    const key = projectKey(imported.blueprintId);
    if (localStorage.getItem(key)
      && !window.confirm(`Thay project ${BLUEPRINTS[imported.blueprintId].title} trên thiết bị bằng bản sao này?`)) return;
    finishStroke();
    if (blueprintId !== imported.blueprintId && pendingSave && !writeProject()) return;
    localStorage.setItem(key, JSON.stringify(imported));
    await openBlueprint(imported.blueprintId);
    rememberBlueprint(imported.blueprintId);
  } catch {
    setSaveStatus('Không nhập được · kiểm tra file và dung lượng lưu trữ', 'error');
  } finally {
    importInput.value = '';
  }
});

window.addEventListener('online', () => {
  connectionStatus.textContent = 'Đang dùng trên thiết bị này';
});
window.addEventListener('offline', () => {
  connectionStatus.textContent = 'Ngoại tuyến · project local vẫn dùng được';
});
connectionStatus.textContent = navigator.onLine
  ? 'Đang dùng trên thiết bị này'
  : 'Ngoại tuyến · project local vẫn dùng được';

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  installButton.hidden = false;
});

if (isAppleTouchDevice && !isStandaloneApp) installButton.hidden = false;

installButton.addEventListener('click', async () => {
  if (!deferredInstallPrompt) {
    if (isAppleTouchDevice) showGestureToast('Safari: Chia sẻ → Thêm vào Màn hình chính');
    return;
  }
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  installButton.hidden = true;
});

window.addEventListener('appinstalled', () => {
  installButton.hidden = true;
  deferredInstallPrompt = null;
});

let initialBlueprint = 't34-85';
try {
  const lastBlueprint = localStorage.getItem(LAST_BLUEPRINT);
  if (Object.hasOwn(BLUEPRINTS, lastBlueprint)) initialBlueprint = lastBlueprint;
  else if (localStorage.getItem(projectKey(PROTOTYPE_ID))) initialBlueprint = PROTOTYPE_ID;
} catch { /* The workshop can still open with an in-memory project. */ }
openBlueprint(initialBlueprint);
window.setTimeout(() => showGestureToast('Một ngón để sơn · Hai ngón để xoay / zoom'), 900);

if ('serviceWorker' in navigator) {
  registerSW({
    immediate: true,
    onOfflineReady() {
      if (navigator.onLine) connectionStatus.textContent = 'Đã lưu app shell để mở lại khi offline';
    }
  });
}
