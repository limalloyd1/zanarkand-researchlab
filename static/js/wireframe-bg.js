import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/* ---------- Settings ---------- */
const MODEL_URL    = 'static/assets/temple.glb';
const STYLE        = 'edges';   // 'edges' = clean outline, 'wireframe' = every triangle
const EDGE_ANGLE   = 25;        // 'edges' only: lower = more lines
const WIRE_COLOR   = '#00FF41'; // change to match your palette
const LINE_OPACITY = 0.3;       // keep low so text on top stays readable
const SPIN_SPEED   = 0.15;      // radians per second
const FIT          = 1.8;       // model size in world units
const CAMERA_Z     = 4;

/* ---------- Setup ---------- */
const canvas = document.getElementById('bg');
if (!canvas) throw new Error('wireframe-bg: no <canvas id="bg"> found');

// Pin the canvas behind the page so it never takes up space in the layout.
// Done here (not only in CSS) so a missing or cached stylesheet can't break it.
Object.assign(canvas.style, {
  position: 'fixed',
  top: '0',
  left: '0',
  width: '100vw',
  height: '100vh',
  zIndex: '-1',
  pointerEvents: 'none',
  display: 'block',
});

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setClearColor(0x000000, 0); // transparent, so your page background shows through

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(0, 0.4, CAMERA_Z);
camera.lookAt(0, 0, 0);

const pivot = new THREE.Group();
scene.add(pivot);

const lineMat = new THREE.LineBasicMaterial({ color: WIRE_COLOR, transparent: true, opacity: LINE_OPACITY });
const wireMat = new THREE.MeshBasicMaterial({ color: WIRE_COLOR, wireframe: true, transparent: true, opacity: LINE_OPACITY });

/* ---------- Model ---------- */
function showObject(root) {
  pivot.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  pivot.clear();

  const out = new THREE.Group();
  root.updateMatrixWorld(true);
  root.traverse(node => {
    if (!node.isMesh) return;
    const obj = STYLE === 'wireframe'
      ? new THREE.Mesh(node.geometry, wireMat)
      : new THREE.LineSegments(new THREE.EdgesGeometry(node.geometry, EDGE_ANGLE), lineMat);
    obj.applyMatrix4(node.matrixWorld);
    out.add(obj);
  });

  const box = new THREE.Box3().setFromObject(out);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  out.position.sub(center);

  const holder = new THREE.Group();
  holder.add(out);
  holder.scale.setScalar(FIT / Math.max(size.x, size.y, size.z || 1));
  pivot.add(holder);
}

new GLTFLoader().load(MODEL_URL, gltf => showObject(gltf.scene), undefined, err => {
  console.warn(`wireframe-bg: could not load ${MODEL_URL}. Serve the site over http(s), not file://.`, err);
});

/* ---------- Sizing ---------- */
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.position.z = CAMERA_Z * (camera.aspect < 1 ? (1 / camera.aspect) * 0.8 : 1);
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

/* ---------- Animation ---------- */
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const clock = new THREE.Clock();
let running = true;

function frame() {
  if (!running) return;
  requestAnimationFrame(frame);
  const dt = clock.getDelta();
  if (!reduceMotion.matches) pivot.rotation.y += SPIN_SPEED * dt;
  renderer.render(scene, camera);
}
frame();

document.addEventListener('visibilitychange', () => {
  running = !document.hidden;
  if (running) { clock.getDelta(); frame(); }
});
