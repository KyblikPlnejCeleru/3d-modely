import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/* ------------------------------------------------------------------ */
/*  Renderer / scene                                                   */
/* ------------------------------------------------------------------ */

const BG = 0x16120e;

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(BG);
scene.fog = new THREE.Fog(BG, 20, 46);

const FOV = 30;
const TARGET = new THREE.Vector3(0, 2.35, 0);
const HOME_POS = new THREE.Vector3(4.7, 3.1, 9.6);

const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);
camera.position.copy(HOME_POS);

const controls = new OrbitControls(camera, canvas);
controls.target.copy(TARGET);
controls.enableDamping = true;
controls.dampingFactor = 0.075;
controls.minDistance = 4;
controls.maxDistance = 22;
controls.maxPolarAngle = Math.PI / 2 - 0.02;
controls.autoRotateSpeed = 0.85;
controls.update();

/* ------------------------------------------------------------------ */
/*  Environment + lights                                               */
/* ------------------------------------------------------------------ */

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.42;

const hemi = new THREE.HemisphereLight(0xfff0dd, 0x241a12, 0.5);
scene.add(hemi);

const key = new THREE.DirectionalLight(0xffe9cf, 2.9);
key.position.set(6.4, 9.6, 6.8);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -7;
key.shadow.camera.right = 7;
key.shadow.camera.top = 9;
key.shadow.camera.bottom = -3;
key.shadow.camera.near = 1;
key.shadow.camera.far = 32;
key.shadow.bias = -0.0005;
key.shadow.normalBias = 0.025;
key.shadow.radius = 3;
scene.add(key);

const fill = new THREE.DirectionalLight(0xbdd2e8, 0.55);
fill.position.set(-7.5, 4.4, 3.6);
scene.add(fill);

const rim = new THREE.DirectionalLight(0xffd2a0, 1.45);
rim.position.set(-3.4, 6.2, -7.4);
scene.add(rim);

/* ground: soft pool of light under the gate */

function groundTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const rad = g.createRadialGradient(size / 2, size / 2, size * 0.04, size / 2, size / 2, size * 0.5);
  rad.addColorStop(0, '#3b3229');
  rad.addColorStop(0.55, '#241d17');
  rad.addColorStop(1, '#15110d');
  g.fillStyle = rad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(56, 56),
  new THREE.MeshStandardMaterial({ map: groundTexture(), roughness: 0.97, metalness: 0 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

/* ------------------------------------------------------------------ */
/*  Part metadata                                                      */
/* ------------------------------------------------------------------ */

const LABELS = {
  Sloupek: 'Sloupek',
  Patka: 'Patka',
  Hlavice: 'Hlavice',
  Tram_horni: 'Horní trám',
  Konzola: 'Konzola',
  Prah_kamenny: 'Kamenný práh',
  Klenak: 'Klenák (svorník)',
  Impost: 'Impost',
  Hreby_oblouk: 'Hřeby oblouku',
  Krouzek: 'Kruhové klepadlo',
  Stit_pod_krouzek: 'Kotvicí deska',
  Zamek_deska: 'Zámek',
  Klika_dira: 'Klíčová dírka',
  Zavora: 'Závora',
  Stit_desky: 'Štítové desky',
  Strecha: 'Střešní rovina',
  Hreben: 'Hřeben',
  Okapnice: 'Okapnice',
  Krokov: 'Krokev',
  Deska: 'Prkno',
  Stojka_vnejsi: 'Stojka vnější',
  Stojka_vnitrni: 'Stojka vnitřní',
  Pricel_dolni: 'Příčel dolní',
  Pricel_stredni: 'Příčel střední',
  Vzpera: 'Vzpěra',
  Pant: 'Pant',
  Hreby: 'Hřeby',
  Oblouk: 'Klenební blok',
};

const ROOF = /^(Stit_desky|Strecha_|Hreben|Okapnice_|Krokov_)/;

const SECTIONS = ['Konstrukce', 'Oblouk', 'Křídlo L', 'Křídlo P', 'Kování', 'Střecha a štít'];

function labelFor(name) {
  let side = '';
  let base = name;

  if (/_R$/.test(base)) { side = ' P'; base = base.slice(0, -2); }
  else if (/_L$/.test(base)) { side = ' L'; base = base.slice(0, -2); }
  else if (/_P$/.test(base)) { side = ' P'; base = base.slice(0, -2); }

  const m = base.match(/^(.+?)_(\d+)$/);
  let num = '';
  if (m) {
    base = m[1];
    num = ' ' + Number(m[2]);
  }

  const key = Object.keys(LABELS).sort((a, b) => b.length - a.length).find((k) => base.startsWith(k));
  const label = key ? LABELS[key] : base.replace(/_/g, ' ');
  return label + num + side;
}

function sectionFor(name) {
  if (/^(Sloupek|Patka|Hlavice|Tram_horni|Konzola|Prah_kamenny)/.test(name)) return 'Konstrukce';
  if (/^(Oblouk_|Klenak|Impost|Hreby_oblouk)/.test(name)) return 'Oblouk';
  if (/^(Krouzek|Stit_pod_krouzek|Zamek_deska|Klika_dira|Zavora)/.test(name)) return 'Kování';
  if (ROOF.test(name)) return 'Střecha a štít';
  if (/_L$/.test(name)) return 'Křídlo L';
  if (/_R$/.test(name) || /_P$/.test(name)) return 'Křídlo P';
  return 'Ostatní';
}

/* which lever / opening belongs to which leaf (pivots at x = ±1.30) */
const LEAF_OF = {
  Zamek_deska: 'L',
  Klika_dira: 'L',
  Zavora: 'L',
  Krouzek: 'R',
  Stit_pod_krouzek: 'R',
};

/* ------------------------------------------------------------------ */
/*  State                                                             */
/* ------------------------------------------------------------------ */

const parts = [];
const meshes = [];
const byMesh = new Map();
const byName = new Map();

let model = null;
let leafL = null;
let leafR = null;

let selected = null;
let explodeTarget = 0;
let explodeT = 0;
let openTarget = 0;
let openT = 0;
let roofHidden = false;

const CENTER = new THREE.Vector3(0, 2.2, 0);
const OPEN_ANGLE = 1.15;

const statusEl = document.getElementById('status');
const listEl = document.getElementById('parts-list');
const infoEl = document.getElementById('info');
const loadingEl = document.getElementById('loading');
const panelEl = document.getElementById('panel');
const explodeBtn = document.getElementById('explode');
const rotateBtn = document.getElementById('rotate');
const openBtn = document.getElementById('open');
const roofBtn = document.getElementById('roof');
const toggleBtn = document.getElementById('parts-toggle');

/* ------------------------------------------------------------------ */
/*  Load                                                              */
/* ------------------------------------------------------------------ */

new GLTFLoader().load(
  'assets/brana.glb',
  (gltf) => {
    model = gltf.scene;
    scene.add(model);
    model.updateMatrixWorld(true);

    model.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      const m = o.material;
      if (m) {
        m.envMapIntensity = m.metalness > 0.5 ? 1.15 : 0.55;
        m.needsUpdate = true;
      }
      meshes.push(o);
    });

    /* collect part data before any reparenting */
    for (const mesh of meshes) {
      const box = new THREE.Box3().setFromObject(mesh);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const dir = center.clone().sub(CENTER);
      dir.set(dir.x * 0.95, (center.y - CENTER.y) * 0.55 + 0.85, dir.z * 1.25);
      if (dir.lengthSq() < 1e-6) dir.set(0, 1, 0);
      dir.normalize();

      const part = {
        mesh,
        name: mesh.name,
        label: labelFor(mesh.name),
        section: sectionFor(mesh.name),
        size,
        center,
        material: mesh.material ? mesh.material.name : '',
        isRoof: ROOF.test(mesh.name),
        base: new THREE.Vector3(),
        dir,
        _mat: null,
      };
      parts.push(part);
      byMesh.set(mesh, part);
      byName.set(mesh.name, part);
    }

    /* leaf pivots: left at x = -1.30, right at x = +1.30 */
    leafL = new THREE.Group();
    leafL.position.set(-1.30, 0, 0);
    leafR = new THREE.Group();
    leafR.position.set(1.30, 0, 0);
    model.add(leafL, leafR);
    model.updateMatrixWorld(true);

    for (const part of parts) {
      let leaf = null;
      if (part.section === 'Křídlo L' || LEAF_OF[part.name] === 'L') leaf = leafL;
      else if (part.section === 'Křídlo P' || LEAF_OF[part.name] === 'R') leaf = leafR;
      if (leaf) leaf.attach(part.mesh);
    }

    model.updateMatrixWorld(true);
    for (const part of parts) part.base.copy(part.mesh.position);

    buildPanel();
    updateStatus();
    document.getElementById('parts-count').textContent = parts.length;
    loadingEl.classList.add('done');
    setTimeout(() => loadingEl.remove(), 600);
  },
  (e) => {
    if (!e.total) return;
    const pct = Math.round((e.loaded / e.total) * 100);
    statusEl.textContent = 'načítám model… ' + pct + ' %';
  },
  (err) => {
    console.error(err);
    loadingEl.textContent = 'Model se nepodařilo načíst.';
    statusEl.textContent = 'chyba načítání';
  }
);

/* ------------------------------------------------------------------ */
/*  Panel                                                             */
/* ------------------------------------------------------------------ */

function buildPanel() {
  const groups = new Map();
  for (const p of parts) {
    if (!groups.has(p.section)) groups.set(p.section, []);
    groups.get(p.section).push(p);
  }

  for (const name of SECTIONS) {
    const items = groups.get(name);
    if (!items) continue;

    const det = document.createElement('details');
    det.open = name !== 'Kování';
    const sum = document.createElement('summary');
    sum.innerHTML = '<span>' + name + '</span><em>' + items.length + '</em>';
    det.appendChild(sum);

    const wrap = document.createElement('div');
    wrap.className = 'chips';
    for (const p of items) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = p.label;
      b.dataset.name = p.name;
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        select(selected === p ? null : p);
      });
      b.addEventListener('mouseenter', () => preview(p));
      b.addEventListener('mouseleave', () => preview(null));
      wrap.appendChild(b);
    }
    det.appendChild(wrap);
    listEl.appendChild(det);
  }

  document.getElementById('count').textContent = parts.length;
}

function updateStatus() {
  let tris = 0;
  for (const p of parts) {
    const g = p.mesh.geometry;
    tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
  }
  statusEl.textContent = parts.length + ' dílů · ' + new Intl.NumberFormat('cs-CZ').format(tris) + ' trojúhelníků';
}

/* ------------------------------------------------------------------ */
/*  Highlight                                                         */
/* ------------------------------------------------------------------ */

function setEmissive(part, on) {
  if (!part) return;
  const mesh = part.mesh;

  if (on) {
    if (!part._mat) {
      part._mat = mesh.material;
      const hi = mesh.material.clone();
      hi.emissive = new THREE.Color(0xff9c4a);
      hi.emissiveIntensity = 0.5;
      mesh.material = hi;
    }
  } else if (part._mat) {
    mesh.material.dispose();
    mesh.material = part._mat;
    part._mat = null;
  }
}

function preview(part) {
  if (selected) setEmissive(selected, false);
  if (part) setEmissive(part, true);
  else if (selected) setEmissive(selected, true);
}

function select(part) {
  if (selected) setEmissive(selected, false);
  selected = part;

  for (const b of listEl.querySelectorAll('.chip')) {
    b.classList.toggle('on', !!part && b.dataset.name === part.name);
  }
  document.body.classList.toggle('has-selection', !!part);

  if (part) {
    const s = part.size;
    const cm = (v) => Math.round(v * 100);
    infoEl.innerHTML =
      '<b>' + part.label + '</b>' +
      '<span>' + cm(s.x) + ' × ' + cm(s.y) + ' × ' + cm(s.z) + ' cm</span>' +
      (part.material ? '<span>' + part.material.replace(/_/g, ' ') + '</span>' : '') +
      '<i>' + part.name + '</i>';
    setEmissive(part, true);
    const chip = listEl.querySelector('.chip.on');
    if (chip) chip.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  } else {
    infoEl.textContent = 'Klikni na díl ve scéně nebo na položku v seznamu.';
  }
}

/* ------------------------------------------------------------------ */
/*  Picking                                                           */
/* ------------------------------------------------------------------ */

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = null;

canvas.addEventListener('pointerdown', (e) => {
  downPos = { x: e.clientX, y: e.clientY };
});

canvas.addEventListener('pointerup', (e) => {
  if (!downPos) return;
  const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
  downPos = null;
  if (moved > 6) return;

  const r = canvas.getBoundingClientRect();
  pointer.set(
    ((e.clientX - r.left) / r.width) * 2 - 1,
    -((e.clientY - r.top) / r.height) * 2 + 1
  );
  raycaster.setFromCamera(pointer, camera);

  const targets = meshes.filter((m) => m.visible && m.parent && m.parent.visible);
  const hit = raycaster.intersectObjects(targets, false)[0];
  select(hit ? byMesh.get(hit.object) : null);
});

/* ------------------------------------------------------------------ */
/*  UI                                                                */
/* ------------------------------------------------------------------ */

document.getElementById('reset').addEventListener('click', () => {
  camera.position.copy(HOME_POS);
  controls.target.copy(TARGET);
  controls.update();
  select(null);

  if (!leafL) return;

  openTarget = 0;
  openT = 0;
  leafL.rotation.y = 0;
  leafR.rotation.y = 0;
  openBtn.textContent = 'Otevřít křídla';

  explodeTarget = 0;
  explodeT = 0;
  for (const p of parts) p.mesh.position.copy(p.base);
  explodeBtn.textContent = 'Rozložit';

  if (roofHidden) setRoof(false);
});

rotateBtn.addEventListener('click', () => {
  controls.autoRotate = !controls.autoRotate;
  rotateBtn.classList.toggle('on', controls.autoRotate);
});

openBtn.addEventListener('click', () => {
  openTarget = openTarget ? 0 : 1;
  openBtn.classList.toggle('on', !!openTarget);
  openBtn.textContent = openTarget ? 'Zavřít křídla' : 'Otevřít křídla';
});

explodeBtn.addEventListener('click', () => {
  explodeTarget = explodeTarget ? 0 : 1;
  explodeBtn.classList.toggle('on', !!explodeTarget);
  explodeBtn.textContent = explodeTarget ? 'Složit' : 'Rozložit';
});

function setRoof(hide) {
  roofHidden = hide;
  for (const p of parts) {
    if (p.isRoof) p.mesh.visible = !hide;
  }
  roofBtn.textContent = hide ? 'Zobrazit střechu' : 'Skrýt střechu';
  roofBtn.classList.toggle('on', hide);
}
roofBtn.addEventListener('click', () => setRoof(!roofHidden));

panelEl.querySelector('#panel-close').addEventListener('click', () => {
  panelEl.classList.remove('open');
});
toggleBtn.addEventListener('click', () => {
  panelEl.classList.toggle('open');
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') select(null);
});

/* ------------------------------------------------------------------ */
/*  Resize + loop                                                     */
/* ------------------------------------------------------------------ */

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w / h < 0.85 ? 42 : FOV;
  if (w > 900) camera.setViewOffset(w, h, -154, 0, w, h);
  else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

const clock = { last: performance.now() };

function smooth(t) {
  return t * t * (3 - 2 * t);
}

function tick(now) {
  const dt = Math.min((now - clock.last) / 1000, 0.05);
  clock.last = now;

  if (Math.abs(openT - openTarget) > 0.0005) {
    openT += (openTarget - openT) * Math.min(1, dt * 7);
    if (Math.abs(openT - openTarget) < 0.002) openT = openTarget;
    const e = smooth(openT);
    leafL.rotation.y = -OPEN_ANGLE * e;
    leafR.rotation.y = OPEN_ANGLE * e;
  }

  if (Math.abs(explodeT - explodeTarget) > 0.0005) {
    explodeT += (explodeTarget - explodeT) * Math.min(1, dt * 6.5);
    if (Math.abs(explodeT - explodeTarget) < 0.002) explodeT = explodeTarget;
    const e = smooth(explodeT);
    for (const p of parts) {
      p.mesh.position.copy(p.base).addScaledVector(p.dir, e * 1.8);
    }
  }

  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

window.__brana = {
  scene,
  camera,
  renderer,
  controls,
  parts,
  select,
  state: () => ({ openT, explodeT, roofHidden }),
};
