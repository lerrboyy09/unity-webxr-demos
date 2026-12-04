// Functional test — Quest Room (Latihan 1)
// Playwright-core + Chromium headless (SwiftShader). Serve folder via
// python http.server. Target: 11/11 lolos, 0 JS error.
// Termasuk REGRESSION TEST bug 30 Nov 2026 (laporan Sayid): kubus merah
// ditaruh di ring hijau tapi skor tetap 0.
// Jalankan: node functional-test.cjs   (dari folder webxr-demo)
const { chromium } = require('/home/hatch/workspace/unity-vr/webxr-demo-2-physics/node_modules/playwright-core');
const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 8901;
const DIR = __dirname;
const CHROME = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';

const results = [];
function record(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

function waitForServer(port, tries = 40) {
  return new Promise((resolve, reject) => {
    const attempt = (n) => {
      http.get({ host: '127.0.0.1', port, path: '/' }, (res) => { res.resume(); resolve(); })
        .on('error', () => { if (n <= 0) reject(new Error('server tidak jalan')); else setTimeout(() => attempt(n - 1), 250); });
    };
    attempt(tries);
  });
}

(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: DIR, stdio: 'ignore' });
  let browser;
  try {
    await waitForServer(PORT);
    browser = await chromium.launch({
      executablePath: CHROME, headless: true,
      args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
    });
    const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

    await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__demo && document.querySelector('canvas'), null, { timeout: 15000 });
    await sleep(1200);

    // --- helpers ---
    const project = (wx, wy, wz) => page.evaluate(({ wx, wy, wz }) => {
      const cam = window.__demo.camera;
      const P = cam.projectionMatrix.elements, V = cam.matrixWorldInverse.elements;
      const vx = V[0]*wx + V[4]*wy + V[8]*wz + V[12];
      const vy = V[1]*wx + V[5]*wy + V[9]*wz + V[13];
      const vz = V[2]*wx + V[6]*wy + V[10]*wz + V[14];
      const vw = V[3]*wx + V[7]*wy + V[11]*wz + V[15];
      const cx = P[0]*vx + P[4]*vy + P[8]*vz + P[12]*vw;
      const cy = P[1]*vx + P[5]*vy + P[9]*vz + P[13]*vw;
      const cw = P[3]*vx + P[7]*vy + P[11]*vz + P[15]*vw;
      if (cw <= 0) return null;
      return { x: (cx / cw + 1) / 2 * window.innerWidth, y: (1 - cy / cw) / 2 * window.innerHeight };
    }, { wx, wy, wz });
    // Posisi world kubus merah (updateMatrixWorld dulu — matrixWorld bisa basi
    // di SwiftShader yang lambat).
    const cubeWorldPos = () => page.evaluate(() => {
      window.__demo.scene.updateMatrixWorld(true);
      const e = window.__demo.redCube.matrixWorld.elements;
      return { x: e[12], y: e[13], z: e[14] };
    });
    const cubeScreenPos = async () => {
      const p = await cubeWorldPos();
      return project(p.x, p.y, p.z);
    };
    const state = () => page.evaluate(() => {
      const p = window.__demo.redCube.position;
      return {
        score: window.__demo.score,
        held: window.__demo.held.size,
        cube: { x: +p.x.toFixed(3), y: +p.y.toFixed(3), z: +p.z.toFixed(3) },
        hud: document.getElementById('score').textContent,
        toast: document.getElementById('toast').textContent,
        ringHex: window.__demo.ring.material.color.getHex(),
        ringDiscOpacity: window.__demo.ringDisc.material.opacity,
        grabbables: window.__demo.grabbables.length,
        rig: { x: +window.__demo.rig.position.x.toFixed(2), z: +window.__demo.rig.position.z.toFixed(2) },
      };
    });
    const reset = async () => {
      await page.evaluate(() => window.__demo.resetScene());
      await sleep(400);
    };
    // Skenario bawa kubus ke titik (tx, tz) lalu lepas (klik sungguhan).
    // Kubus dipegang 0,85 m di depan kamera -> rig = (tx, 0, tz + 0,85).
    const carryCubeToAndRelease = async (tx, tz) => {
      const s = await cubeScreenPos();
      await page.mouse.click(s.x, s.y); // grab
      await sleep(300);
      await page.evaluate(({ tx, tz }) => {
        window.__demo.rig.position.set(tx, 0, tz + 0.85);
      }, { tx, tz });
      await sleep(400);
      const s2 = await cubeScreenPos();
      await page.mouse.click(s2.x, s2.y); // release
      await sleep(800);
      return state();
    };

    // ---- 1. Canvas WebGL dibuat ----
    record('1. Canvas WebGL dibuat', await page.evaluate(() => !!document.querySelector('canvas')));
    await page.screenshot({ path: path.join(DIR, 'tests', '01-render-desktop.png') });

    // ---- 2. Tanpa JS error saat load ----
    record('2. Tanpa JS error saat load', errors.length === 0, `${errors.length} error`);

    // ---- 3. Grab kubus merah (klik sungguhan) ----
    const sGrab = await cubeScreenPos();
    await page.mouse.click(sGrab.x, sGrab.y);
    await sleep(400);
    let st = await state();
    record('3. Grab kubus merah', st.held === 1, `held=${st.held}`);
    await page.screenshot({ path: path.join(DIR, 'tests', '02-grab-red-cube.png') });

    // ---- 4. Lepas kubus -> jatuh ke lantai (y = restY 0.16), bukan melayang ----
    const sRel = await cubeScreenPos();
    await page.mouse.click(sRel.x, sRel.y);
    await sleep(500);
    st = await state();
    record('4. Lepas kubus jatuh ke lantai', st.held === 0 && Math.abs(st.cube.y - 0.16) < 0.02,
      `held=${st.held}, y=${st.cube.y} (sebelum fix: y=1.45 melayang)`);

    // ---- 5. Teleport ke titik lantai yang diklik ----
    const tp = await project(1.5, 0, -1);
    await page.mouse.click(tp.x, tp.y);
    await sleep(400);
    st = await state();
    record('5. Teleport ke titik yang diklik', Math.abs(st.rig.x - 1.5) < 0.05 && Math.abs(st.rig.z - (-1)) < 0.05,
      `rig=(${st.rig.x}, ${st.rig.z}) target=(1.5, -1)`);

    // ---- 6. REGRESSION (skenario Sayid): kubus ditaruh di tengah ring -> skor +1 ----
    await reset();
    const before6 = await state();
    st = await carryCubeToAndRelease(0, -2.2); // pusat ring (0, -2.2)
    const dist6 = Math.hypot(st.cube.x - 0, st.cube.z - (-2.2));
    record('6. REGRESI Sayid: kubus di tengah ring -> skor naik',
      st.score === before6.score + 1 && st.cube.y < 0.5 && dist6 < 0.1,
      `skor ${before6.score}->${st.score}, kubus=(${st.cube.x}, ${st.cube.y}, ${st.cube.z}), toast="${st.toast}"`);
    await page.screenshot({ path: path.join(DIR, 'tests', '04-score-ring.png') });

    // ---- 7. Kubus di pita ring hijau (radius 0.53) juga terhitung ----
    await reset();
    const before7 = await state();
    st = await carryCubeToAndRelease(0.53, -2.2); // di atas pita hijau 0.45-0.62
    record('7. Kubus di pita ring (r=0.53) terhitung',
      st.score === before7.score + 1,
      `skor ${before7.score}->${st.score} (sebelum fix: radius deteksi 0.45 menolak r=0.53)`);

    // ---- 8. Lepas di luar ring -> skor TIDAK berubah (negative control) ----
    await reset();
    const before8 = await state();
    st = await carryCubeToAndRelease(1.5, -2.2); // 1.5 m dari pusat ring
    record('8. Lepas di luar ring -> skor tetap',
      st.score === before8.score, `skor ${before8.score}->${st.score}`);

    // ---- 9. Tombol COLOR mengubah warna objek ----
    await reset();
    const colorBefore = await page.evaluate(() => window.__demo.redCube.material.color.getHex());
    const cBtn = await project(0, 1.5, -3.35); // tombol COLOR di panel
    await page.mouse.click(cBtn.x, cBtn.y);
    await sleep(300);
    const colorAfter = await page.evaluate(() => window.__demo.redCube.material.color.getHex());
    record('9. Tombol COLOR mengubah warna', colorBefore !== colorAfter,
      `0x${colorBefore.toString(16)} -> 0x${colorAfter.toString(16)}`);

    // ---- 10. Tombol +CUBE menambah kubus ----
    const nBefore = (await state()).grabbables;
    const plusBtn = await project(1.0, 1.5, -3.35); // tombol +CUBE di panel
    await page.mouse.click(plusBtn.x, plusBtn.y);
    await sleep(300);
    st = await state();
    record('10. Tombol +CUBE menambah kubus', st.grabbables === nBefore + 1,
      `${nBefore} -> ${st.grabbables} kubus`);

    // ---- 11. RESET: posisi kembali + ring normal + bisa skor lagi ----
    const rBtn = await project(-1.0, 1.5, -3.35); // tombol RESET di panel
    await page.mouse.click(rBtn.x, rBtn.y);
    await sleep(400);
    st = await state();
    const posOk = Math.abs(st.cube.x - (-0.9)) < 0.02 && Math.abs(st.cube.y - 0.16) < 0.02 && Math.abs(st.cube.z - 0.4) < 0.02;
    const ringOk = st.ringHex === 0x39ff88 && Math.abs(st.ringDiscOpacity - 0.12) < 0.01;
    const before11 = st.score;
    const st11 = await carryCubeToAndRelease(0, -2.2);
    record('11. RESET pulihkan posisi + ring, skor bisa naik lagi',
      posOk && ringOk && st11.score === before11 + 1,
      `kubus home=${posOk}, ring normal=${ringOk}, skor ${before11}->${st11.score}`);
    await page.screenshot({ path: path.join(DIR, 'tests', '03-after-tests.png') });

    // ---- Ringkasan ----
    const passed = results.filter((r) => r.ok).length;
    console.log(`\nHASIL: ${passed}/${results.length} lolos, ${errors.length} JS error`);
    if (passed !== results.length || errors.length) process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
})().catch((e) => { console.error('TEST ERROR:', e); process.exit(1); });
