# 3D Cinema

The original cinema prototype, with its JavaScript and CSS separated into modules. The original scene, controls and seat layout are preserved.

- `main.js` imports Three.js, OrbitControls, RoundedBoxGeometry and the cinema configuration.
- `seatmap.js` contains the original movie and seat data.
- `styles.css` contains the original interface styles.

## Run

With Node.js installed, open PowerShell in this folder and run

```powershell
node server.js
```

Open the address printed in the terminal in your Windows browser. The default is [http://127.0.0.1:5173](http://127.0.0.1:5173). The server uses the Three.js CDN when the package is not installed, so this mode needs internet access.

## Local Three.js and Vite

If you want Three.js installed locally, run `npm.cmd install`, then `npm.cmd run dev`. Open the address Vite prints. You can also run `node server.js` after installation to use the local Three.js package.

Run `npm.cmd run build` to create a production build in `dist`.
