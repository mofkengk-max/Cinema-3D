import http from 'node:http';
import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const threeRoot = path.join(root, 'node_modules', 'three');
let localThree = false;
try { await access(path.join(threeRoot, 'build', 'three.module.js')); localThree = true; } catch {}

const files = new Set(['index.html', 'main.js', 'seatmap.js', 'styles.css']);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const server = http.createServer(async (req, res) => {
  try {
    const name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).replace(/^\//, '') || 'index.html';
    let file;
    if (files.has(name)) file = path.join(root, name);
    else if (localThree && name.startsWith('three/')) {
      file = path.resolve(threeRoot, name.slice(6));
      if (!file.startsWith(threeRoot + path.sep)) throw new Error('File not found');
    } else throw new Error('File not found');
    let content = await readFile(file);
    if (name === 'index.html' && localThree) {
      content = content.toString()
        .replace('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js', '/three/build/three.module.js')
        .replace('https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/', '/three/examples/jsm/');
    }
    res.writeHead(200, { 'Content-Type': (types[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8' });
    res.end(content);
  } catch {
    res.writeHead(404);
    res.end('File not found');
  }
});
server.listen(Number(process.env.PORT || 5173), '127.0.0.1', () => {
  console.log('Cinema is running at http://127.0.0.1:' + server.address().port);
  console.log(localThree ? 'Using installed Three.js.' : 'Using the Three.js CDN. Internet access is required.');
});
