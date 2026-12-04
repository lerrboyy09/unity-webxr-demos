// Functional test — Physics Lab (Latihan 2)
// Playwright-core + Chromium headless (SwiftShader). Serve folder via
// python http.server. Target: 10/10 lolos, 0 JS error.
// Jalankan: node functional-test.cjs   (dari folder webxr-demo-2-physics)
const { chromium } = require('playwright-core');
const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 8902;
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
      http.get({ host: '127.0.0.1', port, path: '/' }, (res) => {
        res.resume();
        resolve();
      }).on('error', () => {
        if (n <= 0) reject(new Error('server tidak jalan'));
        else setTimeout(() => attempt(n - 1), 250);
      });
    };
    attempt(tries);
  });
}

(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT)], {
    cwd: DIR, stdio: 'ignore',
  });
  let browser;
  try {
    await waitForServer(PORT);
    browser = await chromium.launch({
      executablePath: CHROME,
      headless: true,
      args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
    });
    const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

    await page.goto(`http://127.0.0.1:${PORT}/index.html?lite=1`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__demo && document.querySelector('canvas'), null, { timeout: 15000 });
    await sleep(1200); // biarkan 1 detik render + fisika jalan

    const state = (name) => page.evaluate((n) => window.__demo.bodyState(n), name);
    const screenPos = (name) => page.evaluate((n) => {
      const mesh = window.__demo.grabbables.find((m) => m.userData.name === n);
      return mesh ? window.__demo.projectToScreen(mesh) : null;
    }, name);
    const clickAt = async (x, y, shift = false) => {
      if (shift) await page.keyboard.down('Shift');
      await page.mouse.click(x, y);
      if (shift) await page.keyboard.up('Shift');
    };
    const reset = async () => {
      await page.evaluate(() => window.__demo.resetScene());
      await sleep(300);
    };

    // ---- 1. Canvas WebGL dibuat ----
    const hasCanvas = await page.evaluate(() => !!document.querySelector('canvas'));
    record('1. Canvas WebGL dibuat', hasCanvas);

    // ---- 2. Tanpa JS error saat load ----
    record('2. Tanpa JS error saat load', errors.length === 0, `${errors.length} error`);

    // ---- 3. Gravitasi: bola jatuh & diam di lantai ----
    // "Jatuh" dicek dengan polling (bukan sekali di 300 ms): frame
    // headless awal bisa lambat, jadi satu sampel bisa menangkap bola
    // sebelum frame fisika pertama jalan (flake run sebelumnya).
    await reset();
    await page.evaluate(() => window.__demo.placeObject('Ball', -0.4, 2.0, 1.6));
    let falling = false, yMid = 2.0;
    for (let i = 0; i < 8; i++) {
      await sleep(200);
      yMid = (await state('Ball')).pos.y;
      if (yMid < 1.7) { falling = true; break; }
    }
    // "Diam" = kecepatan rendah DAN y sudah di tinggi diam, 2x
    // berturut-turut. Satu sampel saja tidak cukup: di puncak
    // pantulan kecepatan sesaat juga ~0 (bug deteksi di run
    // sebelumnya: y=0,71 dikira diam).
    let settled = null, calmStreak = 0;
    for (let i = 0; i < 30; i++) {
      await sleep(200);
      const s = await state('Ball');
      if (s.speed < 0.05 && Math.abs(s.pos.y - 0.18) < 0.04) {
        calmStreak++;
        if (calmStreak >= 2) { settled = s; break; }
      } else calmStreak = 0;
    }
    const restOk = settled && Math.abs(settled.pos.y - 0.18) < 0.04;
    record('3. Gravitasi: bola jatuh lalu diam di lantai', falling && restOk,
      `y@300ms=${yMid.toFixed(2)}, y_diam=${settled ? settled.pos.y.toFixed(2) : 'tidak diam'}`);

    // ---- 4. Grab satu tangan: balok ringan ----
    await reset();
    const pLight = await screenPos('Block Light');
    await clickAt(pLight.x, pLight.y);
    await sleep(200);
    const sLight = await state('Block Light');
    record('4. Grab 1 tangan: balok ringan (0,5 kg) terpegang', sLight.heldCount === 1 && sLight.heldBy[0] === 'Kanan',
      `held=${JSON.stringify(sLight.heldBy)}`);
    // lepas lagi
    const pLight2 = await screenPos('Block Light');
    await clickAt(pLight2.x, pLight2.y);
    await sleep(200);

    // ---- 5. Balok berat DITOLAK satu tangan ----
    await reset();
    const pHeavy = await screenPos('Block Heavy');
    await clickAt(pHeavy.x, pHeavy.y);
    await sleep(200);
    const sHeavy1 = await state('Block Heavy');
    const toastTxt = await page.evaluate(() => document.getElementById('toast').textContent);
    const hapticReject = await page.evaluate(() =>
      window.__demo.hapticLog.some((e) => e.type === 'reject-too-heavy'));
    record('5. Balok berat (8 kg) ditolak 1 tangan + feedback', sHeavy1.heldCount === 0
      && sHeavy1.pending === 'Kanan' && /berat/i.test(toastTxt) && hapticReject,
      `held=${sHeavy1.heldCount}, pending=${sHeavy1.pending}, toast="${toastTxt.slice(0, 40)}"`);

    // ---- 6. Grab DUA tangan: balok berat terangkat ----
    // (pending dari tes 5 masih aktif <1,5 dtk — klik kiri segera)
    const pHeavy2 = await screenPos('Block Heavy');
    await clickAt(pHeavy2.x, pHeavy2.y, true); // Shift+klik = tangan kiri
    await sleep(300);
    const sHeavy2 = await state('Block Heavy');
    const jointOk = sHeavy2.heldCount === 2
      && sHeavy2.heldBy.includes('Kanan') && sHeavy2.heldBy.includes('Kiri');
    record('6. Grab 2 tangan: balok berat terpegang joint', jointOk,
      `held=${JSON.stringify(sHeavy2.heldBy)}`);
    await page.screenshot({ path: path.join(DIR, 'tests', '02-two-hand-heavy.png') });
    // lepas dua tangan (kanan dulu, lalu kiri)
    const pHeavy3 = await screenPos('Block Heavy');
    await clickAt(pHeavy3.x, pHeavy3.y);
    await sleep(200);
    const pHeavy4 = await screenPos('Block Heavy');
    await clickAt(pHeavy4.x, pHeavy4.y, true);
    await sleep(300);
    const sHeavy3 = await state('Block Heavy');
    record('6b. Lepas 2 tangan: balok kembali bebas', sHeavy3.heldCount === 0,
      `held=${sHeavy3.heldCount}`);

    // ---- 7. Lempar: bola dilempar dengan momentum tangan ----
    // Lepas SAMBIL masih jalan (W masih ditekan) supaya velocity
    // tangan penuh saat release — kalau lepas setelah berhenti,
    // velocity sudah meluruh ke 0 dan lemparan tidak terjadi.
    await reset();
    const pBall = await screenPos('Ball');
    await clickAt(pBall.x, pBall.y); // grab
    await sleep(200);
    await page.keyboard.down('KeyW');
    await sleep(700); // jalan maju sambil memegang bola (velocity konvergen)
    const pBallHeld = await screenPos('Ball');
    const releasePos = (await state('Ball')).pos;
    await clickAt(pBallHeld.x, pBallHeld.y); // lepas = lempar (W masih ditekan)
    await page.keyboard.up('KeyW');
    await sleep(120);
    const sThrow = await state('Ball');
    const throwOk = sThrow.speed > 0.5;
    await sleep(1200);
    const sLand = await state('Ball');
    const dist = Math.hypot(sLand.pos.x - releasePos.x, sLand.pos.z - releasePos.z);
    record('7. Lempar: bola punya velocity & mendarat jauh', throwOk && dist > 0.4,
      `v_lepas=${sThrow.speed.toFixed(2)} m/s, jarak=${dist.toFixed(2)} m`);

    // ---- 8. Tabrakan: bola jatuh -> bounce; bola dilempar -> balok terdorong ----
    await reset();
    const evBefore = await page.evaluate(() => window.__demo.physicsEvents.length);
    await page.evaluate(() => window.__demo.placeObject('Ball', 0.8, 2.0, 1.0));
    await sleep(2500);
    const newEvents = await page.evaluate((n) => window.__demo.physicsEvents.slice(n), evBefore);
    const bounceLogged = newEvents.some((e) => (e.type === 'bounce' || e.type === 'impact')
      && (e.body === 'Ball' || e.a === 'Ball' || e.b === 'Ball'));
    // Bola dilempar horizontal ke sisi balok (lemparan nyata, bukan
    // dijatuhkan vertikal — normal tabrakan vertikal tidak mendorong
    // balok ke samping).
    const evBefore2 = await page.evaluate(() => window.__demo.physicsEvents.length);
    const homeMed = (await state('Block Medium')).home;
    await page.evaluate(() => {
      window.__demo.placeObject('Ball', 1.6, 0.35, 1.0);
      window.__demo.setVelocity('Ball', -3.5, 0.3, 0);
    });
    await sleep(1800);
    const sMed = await state('Block Medium');
    const displaced = Math.hypot(sMed.pos.x - homeMed.x, sMed.pos.z - homeMed.z);
    const newEvents2 = await page.evaluate((n) => window.__demo.physicsEvents.slice(n), evBefore2);
    const impactLogged = newEvents2.some((e) => e.type === 'impact'
      && ((e.a === 'Ball' && e.b === 'Block Medium') || (e.a === 'Block Medium' && e.b === 'Ball')));
    record('8. Tabrakan: bounce saat jatuh + balok terdorong saat dilempar', bounceLogged && displaced > 0.05 && impactLogged,
      `bounce=${bounceLogged}, balok bergeser ${displaced.toFixed(3)} m, impact=${impactLogged}`);

    // ---- 9. Haptics fallback tercatat di log ----
    const hapticOk = await page.evaluate(() => {
      const log = window.__demo.hapticLog;
      return log.some((e) => e.type === 'grab') && log.every((e) => e.via === 'visual' || e.via === 'gamepad');
    });
    record('9. Haptics: event grab tercatat (fallback visual tanpa headset)', hapticOk,
      `total event haptic=${await page.evaluate(() => window.__demo.hapticLog.length)}`);

    // ---- 10. Misi: 3 balok di platform -> skor 3, lalu RESET ----
    await reset();
    await page.evaluate(() => {
      window.__demo.placeObject('Block Light', -0.3, 0.45, -2.4);
      window.__demo.placeObject('Block Medium', 0.3, 0.475, -2.4);
      window.__demo.placeObject('Block Heavy', 0, 0.5, -1.9);
    });
    let mission = null;
    for (let i = 0; i < 25; i++) {
      await sleep(200);
      mission = await page.evaluate(() => ({ score: window.__demo.score, done: window.__demo.missionComplete }));
      if (mission.score === 3 && mission.done) break;
    }
    record('10. Misi: 3 balok di platform -> skor 3 & misi selesai', mission && mission.score === 3 && mission.done,
      `score=${mission ? mission.score : '?'}, done=${mission ? mission.done : '?'}`);
    await page.screenshot({ path: path.join(DIR, 'tests', '03-mission-complete.png') });
    await page.keyboard.press('KeyR');
    await sleep(400);
    const afterReset = await page.evaluate(() => ({
      score: window.__demo.score,
      light: window.__demo.bodyState('Block Light'),
    }));
    const resetOk = afterReset.score === 0
      && Math.abs(afterReset.light.pos.x - afterReset.light.home.x) < 0.02
      && Math.abs(afterReset.light.pos.z - afterReset.light.home.z) < 0.02;
    record('10b. RESET: skor 0 & balok kembali ke home', resetOk,
      `score=${afterReset.score}, light=(${afterReset.light.pos.x.toFixed(2)}, ${afterReset.light.pos.z.toFixed(2)})`);

    // screenshot render awal (diulang di akhir supaya scene bersih)
    await page.screenshot({ path: path.join(DIR, 'tests', '01-render-desktop.png') });

    const passed = results.filter((r) => r.ok).length;
    console.log(`\nHASIL: ${passed}/${results.length} lolos, ${errors.length} JS error`);
    if (errors.length) console.log('JS errors:', errors.slice(0, 5));
    process.exitCode = passed === results.length && errors.length === 0 ? 0 : 1;
  } catch (err) {
    console.error('TEST RUNNER ERROR:', err);
    process.exitCode = 2;
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
})();
