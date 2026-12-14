import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

/* ------------------------------------------------------------------ */
/*  Renderer / scene                                                   */
/* ------------------------------------------------------------------ */

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x454545);
scene.fog = new THREE.Fog(0x454545, 24, 55);

const FOV = 30;
const CAM_Y = 1.1;
const ROW_HALF = 2.62;
const HEIGHT_HALF = 1.5;

const camera = new THREE.PerspectiveCamera(
  FOV,
  window.innerWidth / window.innerHeight,
  0.1,
  140
);

function homeView() {
  const halfTan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const byWidth = ROW_HALF / (halfTan * camera.aspect);
  const byHeight = HEIGHT_HALF / halfTan;
  const dist = Math.max(byWidth, byHeight, 4.6);
  return {
    position: new THREE.Vector3(0, CAM_Y, dist),
    target: new THREE.Vector3(0, CAM_Y, 0),
  };
}

let HOME = homeView();
camera.position.copy(HOME.position);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(HOME.target);
controls.enableDamping = true;
controls.dampingFactor = 0.075;
controls.minDistance = 3;
controls.maxDistance = 20;
controls.maxPolarAngle = Math.PI / 2 - 0.03;
controls.autoRotateSpeed = 1.1;
controls.update();

/* ------------------------------------------------------------------ */
/*  Lights                                                             */
/* ------------------------------------------------------------------ */

scene.add(new THREE.HemisphereLight(0xffffff, 0x5a5a5a, 0.75));

const key = new THREE.DirectionalLight(0xffffff, 1.55);
key.position.set(-4.5, 8, 6);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -7;
key.shadow.camera.right = 7;
key.shadow.camera.top = 7;
key.shadow.camera.bottom = -5;
key.shadow.camera.near = 1;
key.shadow.camera.far = 28;
key.shadow.bias = -0.0005;
key.shadow.radius = 5;
key.shadow.blurSamples = 16;
scene.add(key);

const fill = new THREE.DirectionalLight(0xdfe6ee, 0.45);
fill.position.set(5, 4, -4);
scene.add(fill);

/* ------------------------------------------------------------------ */
/*  Materials                                                          */
/* ------------------------------------------------------------------ */

function gray(hex) {
  return new THREE.MeshStandardMaterial({
    color: hex,
    roughness: 1,
    metalness: 0,
    flatShading: true,
  });
}

const MAT = {
  bottle: gray(0xc9c9c9),
  key: gray(0xcfcfcf),
  crate: gray(0xd2d2d2),
  crateInner: gray(0x9a9a9a),
  stone: gray(0xbdbdbd),
  stick: gray(0xb4b4b4),
  fire: gray(0xe2e2e2),
  sword: gray(0xd4d4d4),
  swordDark: gray(0x9d9d9d),
};

/* ------------------------------------------------------------------ */
/*  Floor, grid, axis gizmos                                           */
/* ------------------------------------------------------------------ */

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(160, 160),
  new THREE.MeshStandardMaterial({ color: 0x545454, roughness: 1 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const grid = new THREE.GridHelper(80, 80, 0x707070, 0x5d5d5d);
grid.position.y = 0.002;
grid.material.transparent = true;
grid.material.opacity = 0.5;
scene.add(grid);

const axisMat = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });

const axisX = new THREE.Mesh(new THREE.BoxGeometry(70, 0.006, 0.032), axisMat(0xb44a4a));
axisX.position.y = 0.006;
scene.add(axisX);

const axisZ = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.006, 70), axisMat(0x55a55a));
axisZ.position.y = 0.006;
scene.add(axisZ);

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function mesh(geometry, material, { x = 0, y = 0, z = 0 } = {}) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/* ------------------------------------------------------------------ */
/*  1 · Potion bottle  (h 1.45, w 0.61)                                */
/* ------------------------------------------------------------------ */

function buildBottle() {
  const g = new THREE.Group();
  g.name = 'PotionBottle';

  const profile = [
    [0.001, 0.0],
    [0.27, 0.0],
    [0.297, 0.05],
    [0.305, 0.28],
    [0.3, 0.46],
    [0.272, 0.62],
    [0.215, 0.77],
    [0.155, 0.9],
    [0.118, 1.0],
    [0.108, 1.08],
    [0.108, 1.15],
  ].map(([r, y]) => new THREE.Vector2(r, y));

  g.add(mesh(new THREE.LatheGeometry(profile, 12), MAT.bottle));

  // ribbed collar
  g.add(mesh(new THREE.CylinderGeometry(0.152, 0.152, 0.058, 8), MAT.bottle, { y: 1.181 }));
  // stopper, lower band
  g.add(mesh(new THREE.CylinderGeometry(0.138, 0.112, 0.075, 8), MAT.bottle, { y: 1.245 }));
  // stopper, flared band
  g.add(mesh(new THREE.CylinderGeometry(0.168, 0.138, 0.062, 8), MAT.bottle, { y: 1.315 }));
  // domed cap
  const dome = mesh(
    new THREE.SphereGeometry(0.145, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    MAT.bottle,
    { y: 1.34 }
  );
  dome.scale.y = 0.78;
  g.add(dome);

  return g;
}

/* ------------------------------------------------------------------ */
/*  2 · Skeleton key  (h 0.88, w 0.33)                                 */
/* ------------------------------------------------------------------ */

function buildKey() {
  const g = new THREE.Group();
  g.name = 'SkeletonKey';

  // bow (ring), facing the camera
  g.add(mesh(new THREE.TorusGeometry(0.115, 0.04, 5, 16), MAT.key, { y: 0.73 }));
  // shaft
  g.add(mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.62, 7), MAT.key, { y: 0.325 }));
  // bit — stepped teeth pointing right
  g.add(mesh(new THREE.BoxGeometry(0.125, 0.055, 0.048), MAT.key, { x: 0.077, y: 0.03 }));
  g.add(mesh(new THREE.BoxGeometry(0.088, 0.048, 0.048), MAT.key, { x: 0.058, y: 0.078 }));

  return g;
}

/* ------------------------------------------------------------------ */
/*  3 · Wooden crate  (w 0.94, h 0.98, d 0.8)                          */
/* ------------------------------------------------------------------ */

const CRATE = { w: 0.94, h: 0.98, d: 0.8, frame: 0.1 };

function cratePanel(w, h) {
  const g = new THREE.Group();
  const f = CRATE.frame;
  const t = 0.06;
  const add = (geo, x, y, z) => {
    const m = mesh(geo, MAT.crate, { x, y, z });
    g.add(m);
    return m;
  };

  add(new THREE.BoxGeometry(w, f, t), 0, h / 2 - f / 2, 0);
  add(new THREE.BoxGeometry(w, f, t), 0, -h / 2 + f / 2, 0);
  add(new THREE.BoxGeometry(f, h - 2 * f, t), -w / 2 + f / 2, 0, 0);
  add(new THREE.BoxGeometry(f, h - 2 * f, t), w / 2 - f / 2, 0, 0);

  // four horizontal slats
  const iw = w - 2 * f - 0.01;
  const ih = h - 2 * f - 0.01;
  const gap = 0.016;
  const n = 4;
  const ph = (ih - gap * (n - 1)) / n;
  for (let i = 0; i < n; i++) {
    const y = ih / 2 - ph / 2 - i * (ph + gap);
    add(new THREE.BoxGeometry(iw, ph, t * 0.55), 0, y, -t * 0.14);
  }

  // diagonal brace, top-left → bottom-right
  const L = Math.hypot(iw, ih) - 0.05;
  const brace = add(new THREE.BoxGeometry(0.1, L, t * 0.62), 0, 0, t * 0.34);
  brace.rotation.z = Math.atan2(iw, ih) - Math.PI;

  return g;
}

function buildCrate() {
  const g = new THREE.Group();
  g.name = 'WoodenCrate';
  const { w, h, d } = CRATE;

  const front = cratePanel(w, h);
  front.position.set(0, h / 2, d / 2);
  g.add(front);

  const back = cratePanel(w, h);
  back.position.set(0, h / 2, -d / 2);
  back.rotation.y = Math.PI;
  g.add(back);

  const left = cratePanel(d, h);
  left.position.set(-w / 2, h / 2, 0);
  left.rotation.y = -Math.PI / 2;
  g.add(left);

  const right = cratePanel(d, h);
  right.position.set(w / 2, h / 2, 0);
  right.rotation.y = Math.PI / 2;
  g.add(right);

  // interior volume seen through the open top
  g.add(
    mesh(new THREE.BoxGeometry(w - 0.18, 0.82, d - 0.18), MAT.crateInner, {
      y: 0.43,
    })
  );

  return g;
}

/* ------------------------------------------------------------------ */
/*  4 · Campfire  (w 1.27, h 0.87)                                     */
/* ------------------------------------------------------------------ */

function buildCampfire() {
  const g = new THREE.Group();
  g.name = 'Campfire';
  const rand = seeded(42);

  // ring of stones
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + (rand() - 0.5) * 0.16;
    const r = 0.52 + rand() * 0.05;
    const sx = 0.13 + rand() * 0.05;
    const sy = 0.08 + rand() * 0.035;
    const sz = 0.12 + rand() * 0.045;
    const stone = mesh(new THREE.IcosahedronGeometry(1, 0), MAT.stone, {
      x: Math.cos(a) * r,
      y: sy * 0.72,
      z: Math.sin(a) * r,
    });
    stone.scale.set(sx, sy, sz);
    stone.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    g.add(stone);
  }

  // teepee of sticks
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + (rand() - 0.5) * 0.3;
    const base = new THREE.Vector3(Math.cos(a) * 0.4, 0.045, Math.sin(a) * 0.4);
    const top = new THREE.Vector3(
      (rand() - 0.5) * 0.14,
      0.56 + rand() * 0.13,
      (rand() - 0.5) * 0.14
    );
    const dir = top.clone().sub(base);
    const len = dir.length();
    const stick = mesh(
      new THREE.CylinderGeometry(0.02, 0.042, len, 6),
      MAT.stick,
      {
        x: (base.x + top.x) / 2,
        y: (base.y + top.y) / 2,
        z: (base.z + top.z) / 2,
      }
    );
    stick.quaternion.setFromUnitVectors(up, dir.normalize());
    g.add(stick);
  }

  // fire lump at the crossing point
  const ember = mesh(new THREE.IcosahedronGeometry(0.14, 0), MAT.fire, { y: 0.64 });
  ember.scale.set(1.1, 0.9, 1.05);
  g.add(ember);

  return g;
}

/* ------------------------------------------------------------------ */
/*  5 · Longsword  (h 1.88, guard w 0.38)                              */
/* ------------------------------------------------------------------ */

function diamondPrism(rings, tipY) {
  const positions = [];
  const ringPts = rings.map(({ y, w, t }) => [
    [-w, y, 0],
    [0, y, t],
    [w, y, 0],
    [0, y, -t],
  ]);

  const pushTri = (a, b, c, ref) => {
    const ab = new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a));
    const ac = new THREE.Vector3().fromArray(c).sub(new THREE.Vector3().fromArray(a));
    const n = new THREE.Vector3().crossVectors(ab, ac);
    if (n.dot(ref) < 0) positions.push(...a, ...c, ...b);
    else positions.push(...a, ...b, ...c);
  };

  for (let i = 0; i < ringPts.length - 1; i++) {
    const A = ringPts[i];
    const B = ringPts[i + 1];
    for (let k = 0; k < 4; k++) {
      const k2 = (k + 1) % 4;
      const quad = [A[k], A[k2], B[k2], B[k]];
      const ref = new THREE.Vector3(
        (A[k][0] + A[k2][0] + B[k][0] + B[k2][0]) / 4,
        0,
        (A[k][2] + A[k2][2] + B[k][2] + B[k2][2]) / 4
      );
      pushTri(quad[0], quad[1], quad[2], ref);
      pushTri(quad[0], quad[2], quad[3], ref);
    }
  }

  const last = ringPts[ringPts.length - 1];
  const tip = [0, tipY, 0];
  for (let k = 0; k < 4; k++) {
    const a = last[k];
    const b = last[(k + 1) % 4];
    const ref = new THREE.Vector3((a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2);
    pushTri(a, b, tip, ref);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildSword() {
  const g = new THREE.Group();
  g.name = 'Longsword';

  // pommel
  const pommel = mesh(new THREE.SphereGeometry(0.07, 10, 6), MAT.sword, { y: 0.068 });
  pommel.scale.y = 0.85;
  g.add(pommel);

  // grip with wrapping bands
  g.add(mesh(new THREE.CylinderGeometry(0.035, 0.042, 0.26, 8), MAT.swordDark, { y: 0.235 }));
  for (let i = 0; i < 4; i++) {
    g.add(
      mesh(new THREE.CylinderGeometry(0.047, 0.049, 0.016, 8), MAT.sword, {
        y: 0.145 + i * 0.062,
      })
    );
  }

  // crossguard
  g.add(mesh(new THREE.BoxGeometry(0.34, 0.052, 0.09), MAT.sword, { y: 0.4 }));
  g.add(mesh(new THREE.BoxGeometry(0.062, 0.08, 0.1), MAT.sword, { x: -0.15, y: 0.4 }));
  g.add(mesh(new THREE.BoxGeometry(0.062, 0.08, 0.1), MAT.sword, { x: 0.15, y: 0.4 }));

  // blade
  const blade = mesh(
    diamondPrism(
      [
        { y: 0.42, w: 0.062, t: 0.022 },
        { y: 0.8, w: 0.056, t: 0.02 },
        { y: 1.4, w: 0.044, t: 0.016 },
        { y: 1.84, w: 0.026, t: 0.011 },
      ],
      1.96
    ),
    MAT.sword
  );
  g.add(blade);

  return g;
}

/* ------------------------------------------------------------------ */
/*  Lineup — spacing measured from the reference                      */
/* ------------------------------------------------------------------ */

const props = new THREE.Group();
props.name = 'Props';

const lineup = [
  { build: buildBottle, x: -1.99 },
  { build: buildKey, x: -1.07 },
  { build: buildCrate, x: 0 },
  { build: buildCampfire, x: 1.34 },
  { build: buildSword, x: 2.4 },
];

for (const item of lineup) {
  const obj = item.build();
  obj.position.set(item.x, 0, 0);
  props.add(obj);
}
scene.add(props);

const params = new URLSearchParams(location.search);
const soloParam = params.get('solo');
if (soloParam !== null) {
  props.children.forEach((obj, i) => {
    obj.visible = i === Number(soloParam);
  });
}
if (params.has('plain')) {
  floor.visible = false;
  grid.visible = false;
  axisX.visible = false;
  axisZ.visible = false;
  scene.background = new THREE.Color(0x2a2a2a);
  scene.fog = null;
}

/* ------------------------------------------------------------------ */
/*  UI                                                                 */
/* ------------------------------------------------------------------ */

if (new URLSearchParams(location.search).has('capture')) {
  document.body.classList.add('capture');
}

const statusEl = document.getElementById('status');
const rotateBtn = document.getElementById('rotate');
const resetBtn = document.getElementById('reset');
const downloadBtn = document.getElementById('download');

let autoRotate = false;
rotateBtn?.addEventListener('click', () => {
  autoRotate = !autoRotate;
  controls.autoRotate = autoRotate;
  rotateBtn.classList.toggle('on', autoRotate);
});

resetBtn?.addEventListener('click', () => {
  HOME = homeView();
  camera.position.copy(HOME.position);
  controls.target.copy(HOME.target);
  controls.update();
});

function exportGLB(onDone, onError) {
  const exporter = new GLTFExporter();
  exporter.parse(
    props,
    (result) => {
      const blob = new Blob([result], { type: 'model/gltf-binary' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'lowpoly-props.glb';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      onDone?.(result);
    },
    (err) => {
      console.error(err);
      onError?.(err);
    },
    { binary: true }
  );
}

downloadBtn?.addEventListener('click', () => {
  exportGLB(undefined, () => {
    if (statusEl) statusEl.textContent = 'Export selhal';
  });
});

if (params.has('export')) {
  exportGLB(
    (buf) => {
      document.body.dataset.glb = `ok:${buf.byteLength}`;
      if (statusEl) statusEl.textContent = `GLB OK · ${(buf.byteLength / 1024).toFixed(0)} kB`;
    },
    () => {
      document.body.dataset.glb = 'error';
    }
  );
}

/* ------------------------------------------------------------------ */
/*  Resize / loop                                                      */
/* ------------------------------------------------------------------ */

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

window.__props = { scene, camera, renderer, controls };

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});

if (statusEl) statusEl.textContent = 'model OK · 5 objektů';
document.body.dataset.ready = '1';
