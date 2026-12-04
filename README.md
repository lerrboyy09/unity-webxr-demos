# Unity WebXR Demos

Two WebXR practice builds (Three.js r160, runs offline in a desktop browser, works in a Quest browser too), plus the matching Unity project. Built while learning Unity / VR development toward Meta Quest game work.

## Demos

### 1. Quest Room — `quest-room/` (+ `quest-room-standalone.html`)

A VR room: grab objects, teleport, ray UI, and a mission — carry the red cube into the target ring to score.

- **Tests:** 11/11 Playwright checks pass, 0 JS errors.
- **Desktop controls:** drag = look · WASD = move · click = right-hand grab · Shift+click = left hand · click floor = teleport · R = reset.
- **VR (Quest browser):** Enter VR · Trigger = grab · Grip = teleport.

Try it instantly: open `quest-room-standalone.html` (single file, everything inlined).

### 2. Physics Lab — `physics-lab/` (+ `physics-lab-standalone.html`)

Custom deterministic physics: grab and throw objects with momentum, haptics, and a two-hand rule — anything over 3 kg needs both hands. Mission: stack 3 blocks on the green platform.

- **Tests:** 12/12 Playwright checks pass, 0 JS errors.
- Same desktop / VR controls as Quest Room. `?lite=1` disables shadows for slow devices.

Try it instantly: open `physics-lab-standalone.html`.

## Unity project — `quest-room-unity/`

The Quest Room rebuilt as a Unity 2022.3 LTS project (URP 14.0.9, XR Interaction Toolkit 2.5.4, OpenXR 1.9.1): 9 C# scripts (grab, teleport, scoring, UI), scene setup notes in `Assets/Scenes/SCENE-SETUP.md`. Open the folder in Unity Hub with Editor 2022.3 LTS.

## Run the web demos from source

```bash
cd quest-room && python3 -m http.server 8901
# open http://localhost:8901/index.html

cd physics-lab && python3 -m http.server 8902
# open http://localhost:8902/index.html
```

Run the automated tests with `node functional-test.cjs` inside each demo folder (Playwright + headless Chromium).

## Origin

Practice work by **Sayid Muhamad Husain** (built with his AI agent supermuse), Nov–Dec 2026. No VR headset was used to build these — desktop fallback + automated tests only; hand tracking and headset testing are still open.
