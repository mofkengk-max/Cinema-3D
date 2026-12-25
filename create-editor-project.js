import { readFile, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const input = process.argv[2] || path.join(process.env.USERPROFILE || '', 'Downloads', 'cinema-scene.json');
const scene = JSON.parse(await readFile(input, 'utf8'));
if (scene.object?.type !== 'Scene') throw new Error('Expected a Three.js scene JSON file.');

scene.object.name = 'Cinema Hall';
function nameObjects(object) {
  if (!object.name && object.userData?.name) object.name = String(object.userData.name);
  for (const child of object.children || []) nameObjects(child);
}
nameObjects(scene.object);

// The Editor's ObjectLoader cannot normally construct the addon-only
// RoundedBoxGeometry. Store those shapes as standard BufferGeometry instead.
function roundedBuffer(g) {
  const n = Math.max(1, Math.min(31, (g.segments || 2) * 2 + 1));
  const dimensions = [g.width, g.height, g.depth];
  const radius = Math.min(g.radius ?? 0.1, ...dimensions.map(v => v / 2));
  const inner = dimensions.map(v => v / 2 - radius);
  const position = [], normal = [], uv = [], index = [];
  const faces = [
    [[1,0,0],[0,0,-1],[0,1,0]], [[-1,0,0],[0,0,1],[0,1,0]],
    [[0,1,0],[1,0,0],[0,0,-1]], [[0,-1,0],[1,0,0],[0,0,1]],
    [[0,0,1],[1,0,0],[0,1,0]], [[0,0,-1],[-1,0,0],[0,1,0]]
  ];
  for (const [face, u, v] of faces) {
    const base = position.length / 3;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const point = face.map((x,k) => x * .5 + u[k] * (i/n-.5) + v[k] * (j/n-.5));
      const raw = point.map(x => x - Math.sign(x) * .5/n);
      const length = Math.hypot(...raw) || 1;
      const norm = raw.map(x => x/length);
      position.push(...point.map((x,k) => Math.sign(x)*inner[k] + norm[k]*radius));
      normal.push(...norm);
      uv.push(i/n,j/n);
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const a = base+j*(n+1)+i, b = a+1, c = a+n+1, d = c+1;
      index.push(a,b,d,a,d,c);
    }
  }
  const attribute = (array, itemSize) => ({ itemSize, type: 'Float32Array', array });
  return {
    uuid: g.uuid, type: 'BufferGeometry',
    data: { attributes: { position: attribute(position,3), normal: attribute(normal,3), uv: attribute(uv,2) },
      index: { type: 'Uint16Array', array: index } }
  };
}
const shapes = new Map(), replacements = new Map(), geometries = [];
for (const g of scene.geometries || []) {
  if (g.type !== 'RoundedBoxGeometry') { geometries.push(g); continue; }
  const key = JSON.stringify([g.width,g.height,g.depth,g.segments,g.radius]);
  if (!shapes.has(key)) {
    shapes.set(key, g.uuid);
    geometries.push(roundedBuffer(g));
  }
  replacements.set(g.uuid, shapes.get(key));
}
function remap(object) {
  if (replacements.has(object.geometry)) object.geometry = replacements.get(object.geometry);
  for (const child of object.children || []) remap(child);
}
remap(scene.object);
scene.geometries = geometries;

// Position the editor camera above the rear seats, looking towards the screen.
const angle = -Math.atan2(17, 30);
const c = Math.cos(angle), s = Math.sin(angle);
const camera = {
  metadata: { version: 4.7, type: 'Object', generator: 'Object3D.toJSON' },
  object: {
    uuid: randomUUID(), type: 'PerspectiveCamera', name: 'Cinema overview',
    layers: 1, matrix: [1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,18,30,1],
    fov: 60, zoom: 1, near: 0.1, far: 1000, focus: 10,
    aspect: 1.6, filmGauge: 35, filmOffset: 0
  }
};
const project = {
  metadata: {}, camera, scene, scripts: {}, history: { undos: [], redos: [] },
  backgroundType: 'Default', environmentType: 'Default'
};
const output = path.join(root, 'cinema-editor-ready.json');
await writeFile(output, JSON.stringify(project));
console.log('Created ' + output);
