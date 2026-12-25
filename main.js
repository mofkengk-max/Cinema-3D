import * as THREE from 'three';
import { CINEMA } from './seatmap.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const { movie, price, rows: LAYOUT, booked: BOOKED } = CINEMA;
const { seatSpacing: GAP, rowDepth: DEEP, rowRise: RISE, eyeHeight: EYE,
  screenWidth: SW, screenHeight: SH, screenBottom: SB, frontRowDistance: FRONT } = CINEMA.metres;
const screenZ = -1 - FRONT; // the front row sits at z = -1
const ROWS = LAYOUT.length;
const SEATS_PER_ROW = 15; // widest row, in columns
const SEAT_COLOR = 0xa3213a;
const PICKED_COLOR = 0x62b436;
const VIEW_COLOR = 0xffc830;
const BOOKED_COLOR = 0x55555f;
const baseColor = name => BOOKED.includes(name) ? BOOKED_COLOR : SEAT_COLOR;

// Scene, camera, renderer
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 100);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);
scene.background = new THREE.Color(0x0d0914);
scene.add(new THREE.HemisphereLight(0xfff1dd, 0x221833, 1.4));
const lamp = new THREE.DirectionalLight(0xffffff, 1.2);
lamp.position.set(5, 12, 6);
const screenGlow = new THREE.PointLight(0x9fb4ff, 40, 22);
screenGlow.position.set(0, 4, screenZ + 2);
scene.add(lamp, screenGlow);

const controls = new OrbitControls(camera, renderer.domElement);
controls.maxPolarAngle = Math.PI * 0.52; // stops you going under the floor
controls.minDistance = 1.5;
controls.maxDistance = 35;

function box(w, h, d, color, x, y, z, parent = scene) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshLambertMaterial({ color })
  );
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

// A box with soft corners, for the seats
function soft(w, h, d, color, x, y, z, parent) {
  const mesh = box(w, h, d, color, x, y, z, parent);
  mesh.geometry = new RoundedBoxGeometry(w, h, d, 3, 0.07);
}

// Floating text for row letters and signs
function text(words, x, y, z, width) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(words, 128, 32);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map }));
  sprite.position.set(x, y, z);
  sprite.scale.set(width, width / 4, 1);
  scene.add(sprite);
}

// Seat name on the back of a seat
function seatTag(words, x, y, z, parent) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(words, 64, 32);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const tag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.45, 0.225),
    new THREE.MeshBasicMaterial({ map, transparent: true })
  );
  tag.position.set(x, y, z);
  parent.add(tag);
  return tag;
}

// Screen and front floor
const poster = document.createElement('canvas');
poster.width = 1024;
poster.height = 410;
const art = poster.getContext('2d');
art.fillStyle = '#f4f6ff';
art.fillRect(0, 0, 1024, 410);
art.fillStyle = '#14101c';
art.textAlign = 'center';
art.font = 'bold 72px sans-serif';
art.fillText(movie.title, 512, 200);
art.font = '40px sans-serif';
art.fillText(movie.showing, 512, 280);
const screenMap = new THREE.CanvasTexture(poster);
screenMap.colorSpace = THREE.SRGBColorSpace;

const screen = new THREE.Mesh(
  new THREE.PlaneGeometry(SW, SH),
  new THREE.MeshBasicMaterial({ color: 0xf4f6ff, map: screenMap })
);
screen.position.set(0, SB + SH / 2, screenZ);
scene.add(screen);

const half = SEATS_PER_ROW * GAP / 2;
const aisleX = half + 1.7;
box(2 * half + 5.6, 0.2, FRONT, 0x2a2433, 0, -0.3, (screenZ - 2.2) / 2);

// Rows, seats and side stairs
const seats = [];
function group(name) {
  const g = new THREE.Group();
  g.userData.name = name;
  scene.add(g);
  return g;
}
const stairs = { '-1': group('Stairs, left side'), '1': group('Stairs, right side') };
for (let r = 0; r < ROWS; r++) {
  const y = r * RISE;
  const z = -1 + r * DEEP;
  const letter = String.fromCharCode(65 + r);
  box(2 * half + 2, y + 0.2, DEEP, 0x3a3346, 0, y / 2 - 0.1, z);

  for (const side of [-1, 1]) {
    // two small steps for every row
    for (const [dz, top] of [[-DEEP / 4, y - RISE / 2], [DEEP / 4, y]]) {
      box(1.4, top + 0.2, DEEP / 2, 0x6b6280, side * aisleX, (top - 0.2) / 2, z + dz, stairs[side]);
      box(1.4, 0.04, 0.08, 0xffd36b, side * aisleX, top, z + dz - DEEP / 4 + 0.04, stairs[side]); // step light
    }
    text(letter, side * (half + 0.5), y + 0.5, z, 1.6);
  }

  const [startColumn, names] = LAYOUT[r];
  names.forEach((name, i) => {
    const x = (startColumn + i - (SEATS_PER_ROW - 1) / 2) * GAP;
    const seat = new THREE.Group();
    soft(0.55, 0.2, 0.6, baseColor(name), x, y + 0.4, z, seat);
    soft(0.55, 0.7, 0.15, baseColor(name), x, y + 0.75, z + 0.3, seat);
    seat.userData = { name, row: r + 1, x, y, z };
    seatTag(name, x, y + 0.82, z + 0.38, seat);
    seatTag(name, x, y + 0.82, z + 0.22, seat).rotation.y = Math.PI; // faces the screen
    scene.add(seat);
    seats.push(seat);
  });
}

text('Back of cinema', 0, (ROWS - 1) * RISE + 1.8, -1 + ROWS * DEEP, 5);

// Armrests (drawn in one go to stay fast)
const arms = new THREE.InstancedMesh(
  new RoundedBoxGeometry(0.09, 0.09, 0.55, 2, 0.04),
  new THREE.MeshLambertMaterial({ color: 0x17121f }),
  seats.length * 2
);
const spot = new THREE.Matrix4();
seats.forEach((seat, i) => {
  const { x, y, z } = seat.userData;
  [-GAP / 2, GAP / 2].forEach((dx, j) => {
    arms.setMatrixAt(i * 2 + j, spot.makeTranslation(x + dx, y + 0.6, z + 0.02));
  });
});
scene.add(arms);

// Back wall and curtains around the screen
box(SW + 8, 9, 0.2, 0x140d1c, 0, 3, screenZ - 0.4);
const fold = new THREE.CylinderGeometry(0.28, 0.28, 8, 12);
const velvet = new THREE.MeshLambertMaterial({ color: 0x7a0f24 });
for (const side of [-1, 1]) {
  for (let i = 0; i < 6; i++) {
    const curtain = new THREE.Mesh(fold, velvet);
    curtain.position.set(side * (SW / 2 + 0.3 + i * 0.45), 3.5, screenZ + (i % 2) * 0.15);
    scene.add(curtain);
  }
}

// Entrances at the top of the stairs
const topY = (ROWS - 1) * RISE;             // height of the last row
const doorZ = -1 + (ROWS - 1) * DEEP + 1.3;  // just behind the last row
const lift = topY + 0.2;
const doors = [];
for (const side of [-1, 1]) {
  box(1.4, lift, 1.4, 0x6b6280, side * aisleX, (topY - 0.2) / 2, doorZ, stairs[side]); // landing
  const x = side * (half + 2.45);
  const door = group(side < 0 ? 'Entrance, left side' : 'Entrance, right side');
  doors.push(door);
  box(0.1, 2.2, 1.2, 0x07050a, x, 0.9 + lift, doorZ, door);
  box(0.2, 2.4, 0.15, 0x3fbf7f, x, 1 + lift, doorZ - 0.65, door);
  box(0.2, 2.4, 0.15, 0x3fbf7f, x, 1 + lift, doorZ + 0.65, door);
  box(0.2, 0.15, 1.45, 0x3fbf7f, x, 2.2 + lift, doorZ, door);
  text('Entrance', x, 2.65 + lift, doorZ, 2.4);
}

// A simple person, shown in 3rd person view
const person = new THREE.Group();
box(0.42, 0.5, 0.25, 0x3478f6, 0, 0.75, 0.08, person);  // body
box(0.4, 0.15, 0.45, 0x22304a, 0, 0.57, -0.1, person);  // legs
const head = new THREE.Mesh(
  new THREE.SphereGeometry(0.16, 16, 12),
  new THREE.MeshLambertMaterial({ color: 0x8d5a3b })
);
head.position.set(0, 1.18, 0.08);
person.add(head);
person.visible = false;
scene.add(person);

const label = document.getElementById('label');
const view = document.getElementById('view');
const back = document.getElementById('back');
let picked = null;
let mode = 'hall';
const seatBtn = document.getElementById('seatBtn');
const frame = document.getElementById('frame');
const preview = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 100);

function paint(seat, color) {
  seat.children.forEach(part => part.material.emissive && part.material.color.set(color));
}

document.querySelector('#movie summary').textContent = movie.title;
document.getElementById('info').innerHTML =
  `<p>${movie.venue}<br>${movie.showing}</p>` +
  `<p>Age rating: ${movie.rating}<br>Running time: ${movie.minutes} min<br>Directors: ${movie.directors}<br>Cast includes ${movie.cast}</p>` +
  `<p>${movie.story}</p><p>Screen: ${SW} m x ${SH} m</p>`;

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let flight = null;

// Glide the camera to a new spot while turning towards a target
function flyTo(position, target, orbit) {
  const turn = new THREE.Matrix4().lookAt(position, target, camera.up);
  controls.enabled = false;
  flight = {
    from: camera.position.clone(),
    fromTurn: camera.quaternion.clone(),
    to: position,
    toTurn: new THREE.Quaternion().setFromRotationMatrix(turn),
    target, orbit,
    start: performance.now(),
    length: calm ? 1 : 1400
  };
}

function moveCamera() {
  if (!flight) return;
  const t = Math.min((performance.now() - flight.start) / flight.length, 1);
  const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  camera.position.lerpVectors(flight.from, flight.to, eased);
  camera.position.y += Math.sin(Math.PI * eased) * 0.8; // gentle arc over the seats
  camera.quaternion.slerpQuaternions(flight.fromTurn, flight.toTurn, eased);
  if (t < 1) return;
  if (flight.orbit) {
    controls.target.copy(flight.target);
    controls.enabled = true;
    controls.update();
  }
  flight = null;
}

const chosen = new Set();
const add = document.getElementById('add');
const cart = document.getElementById('cart');

function recolor(seat) {
  const { name } = seat.userData;
  paint(seat, BOOKED.includes(name) ? BOOKED_COLOR : chosen.has(seat) ? PICKED_COLOR
    : seat === picked ? VIEW_COLOR : SEAT_COLOR);
}

function updateCart() {
  add.hidden = !picked || BOOKED.includes(picked.userData.name);
  add.textContent = chosen.has(picked) ? 'Remove seat' : 'Add seat';
  const names = [...chosen].map(seat => seat.userData.name);
  cart.textContent = names.length
    ? `Your seats: ${names.join(', ')}\nTotal: R${names.length * price} (example price)`
    : '';
}

add.addEventListener('click', () => {
  chosen.has(picked) ? chosen.delete(picked) : chosen.add(picked);
  recolor(picked);
  updateCart();
});

function showHall() {
  const old = picked;
  picked = null;
  if (old) recolor(old);
  updateCart();
  mode = 'hall';
  frame.hidden = true;
  person.visible = false;
  flyTo(new THREE.Vector3(0, 11, 18), new THREE.Vector3(0, 1, 0), true);
  seatBtn.hidden = view.hidden = back.hidden = true;
  label.textContent = 'Drag to look around. Click a seat.';
}

function showSeat(seat) {
  const old = picked;
  picked = seat;
  if (old) recolor(old);
  const { name, row, x, y, z } = seat.userData;
  const booked = BOOKED.includes(name);
  recolor(seat);

  preview.position.set(x, y + EYE, z);
  preview.lookAt(screen.position);
  frame.querySelector('span').textContent = 'View from ' + name;
  frame.hidden = mode === 'seat';

  if (mode === 'third') {
    person.position.set(x, y, z);
    person.visible = true;
    flyTo(new THREE.Vector3(x + 1.5, y + 3, z + 3.5), new THREE.Vector3(x, y + 1, z), true);
  } else if (mode === 'seat') {
    person.visible = false;
    flyTo(new THREE.Vector3(x, y + EYE, z), screen.position, false);
  }

  const eye = new THREE.Vector3(x, y + EYE, z);
  const depth = z - screenZ;
  const left = new THREE.Vector3(-SW / 2 - x, 0, -depth);
  const right = new THREE.Vector3(SW / 2 - x, 0, -depth);
  const degrees = THREE.MathUtils.radToDeg;
  const side = Math.abs(x) < 2.5 * GAP ? 'Centre' : x < 0 ? 'Left' : 'Right';
  label.textContent =
    `Seat ${name} (row ${row})\n` +
    `Status: ${booked ? 'Booked' : 'Available'}\n` +
    `Distance to screen: ${eye.distanceTo(screen.position).toFixed(1)} m\n` +
    `Screen fills ${Math.round(degrees(left.angleTo(right)))}° across your view\n` +
    `Position: ${side}, ${Math.round(degrees(Math.atan(Math.abs(x) / depth)))}° off centre\n` +
    `Height above front row: ${y.toFixed(2)} m`;
  updateCart();
  seatBtn.hidden = mode === 'seat';
  view.hidden = mode === 'third';
  back.hidden = false;
}

function setMode(next) {
  mode = next;
  showSeat(picked);
}
seatBtn.addEventListener('click', () => setMode('seat'));
frame.addEventListener('click', () => setMode('seat'));
view.addEventListener('click', () => setMode('third'));
back.addEventListener('click', showHall);

// Drag to look around in seat view
camera.rotation.order = 'YXZ'; // turn first, then tilt
let dragging = false, lastX = 0, lastY = 0;
renderer.domElement.addEventListener('pointerdown', e => {
  dragging = true;
  lastX = e.clientX;
  lastY = e.clientY;
});
renderer.domElement.addEventListener('pointermove', e => {
  if (!dragging || mode !== 'seat' || flight) return;
  camera.rotation.y += (e.clientX - lastX) * 0.003;
  camera.rotation.x = THREE.MathUtils.clamp(
    camera.rotation.x + (e.clientY - lastY) * 0.003, -1.2, 1.2
  );
  lastX = e.clientX;
  lastY = e.clientY;
});
for (const type of ['pointerup', 'pointercancel']) {
  addEventListener(type, () => dragging = false);
}

// Click detection (ignores drags)
const raycaster = new THREE.Raycaster();
let downX = 0, downY = 0;
renderer.domElement.addEventListener('pointerdown', e => {
  downX = e.clientX;
  downY = e.clientY;
});
renderer.domElement.addEventListener('pointerup', e => {
  if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
  const pointer = new THREE.Vector2(
    (e.clientX / innerWidth) * 2 - 1,
    -(e.clientY / innerHeight) * 2 + 1
  );
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects([...seats, screen])[0];
  if (!hit) return;
  if (hit.object === screen) showHall(); // the screen is also a way back
  else showSeat(hit.object.parent);
});

// Hover highlight (mouse only, touch screens have no hover)
screen.userData.name = 'Back to hall';
const features = [...seats, ...Object.values(stairs), ...doors, screen];
const tip = document.getElementById('tip');
let hovered = null;

function glow(object, on) {
  if (object === screen) return screen.material.color.set(on ? 0xbfd4ff : 0xf4f6ff);
  object.traverse(part => part.material?.emissive?.set(on ? 0x555555 : 0x000000));
}

function hover(object, e) {
  if (hovered && hovered !== object) glow(hovered, false);
  hovered = object;
  tip.hidden = !object;
  renderer.domElement.style.cursor = object ? 'pointer' : 'default';
  if (!object) return;
  glow(object, true);
  tip.textContent = object.userData.name;
  tip.style.left = e.clientX + 14 + 'px';
  tip.style.top = e.clientY + 14 + 'px';
}

renderer.domElement.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || dragging) return hover(null);
  raycaster.setFromCamera(new THREE.Vector2(
    (e.clientX / innerWidth) * 2 - 1,
    -(e.clientY / innerHeight) * 2 + 1
  ), camera);
  let object = raycaster.intersectObjects(features)[0]?.object;
  while (object && !object.userData.name) object = object.parent;
  hover(object || null, e);
});
renderer.domElement.addEventListener('pointerleave', () => hover(null));

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

camera.position.set(0, 18, 30);
camera.lookAt(0, 1, 0);
showHall();
renderer.setAnimationLoop(() => {
  moveCamera();
  renderer.setViewport(0, 0, innerWidth, innerHeight);
  renderer.render(scene, camera);
  if (frame.hidden) return;

  const box = frame.getBoundingClientRect();
  const bottom = innerHeight - box.bottom;
  const seated = person.visible;
  person.visible = false; // so the head does not block the preview
  renderer.setScissorTest(true);
  renderer.setScissor(box.left, bottom, box.width, box.height);
  renderer.setViewport(box.left, bottom, box.width, box.height);
  renderer.render(scene, preview);
  renderer.setScissorTest(false);
  person.visible = seated;
});

const exportButton = document.createElement('button');
exportButton.textContent = 'Export to Three.js';
document.getElementById('bar').appendChild(exportButton);

exportButton.onclick = () => {
  const json = JSON.stringify(scene.toJSON());
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = 'cinema-scene.json';
  link.click();

  URL.revokeObjectURL(url);
};