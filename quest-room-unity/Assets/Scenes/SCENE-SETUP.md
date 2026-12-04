# Quest Room — Scene Setup (Inspector Configuration)

> STATUS: panduan setup ini ditulis untuk dibuka di Unity Editor 2022.3 LTS.
> Scene `.unity` TIDAK disertakan sebagai file buatan tangan — file scene
> yang ditulis manual tanpa Editor berisiko tidak valid, jadi scene harus
> dibuat di Editor mengikuti langkah di bawah (sekali buat, ±20 menit).
> Yang sudah jadi dan siap dipakai: semua script C# + manifest package.

## 0. Project baru

1. Unity Hub → New Project → **3D (URP)** → Unity **2022.3 LTS** → nama `QuestRoom`.
2. Copy folder `Assets/Scripts` dan `Packages/manifest.json` dari project ini
   ke project baru (atau copy seluruh folder `quest-room-unity` lalu buka
   sebagai project — Unity akan me-resolve package dari manifest).
3. Buka Package Manager → pastikan terinstal:
   `XR Interaction Toolkit 2.5.4`, `OpenXR Plugin 1.9.1`,
   `XR Plugin Management 4.4.0`, `Input System 1.7.0`,
   `TextMeshPro 3.0.6`, `Universal RP 14.0.9`.
4. Edit → Project Settings → **XR Plug-in Management** → centang **OpenXR**
   (tab Android + Standalone) → Interaction Profiles → tambah
   **Oculus Touch Controller Profile**.
5. Edit → Project Settings → Player → Android:
   - Color Space: **Linear**, Graphics API: **Vulkan** (Quest),
   - Minimum API Level: **Android 10 (API 29)**,
   - Scripting Backend: **IL2CPP**, Target Architectures: **ARM64**.
6. Edit → Project Settings → XR Plug-in Management → OpenXR →
   Render Mode: **Single Pass Instanced** (wajib untuk performa Quest).

## 1. XR Origin (XR Rig)

Hierarchy → XR → **XR Origin (VR)** (template dari XRI 2.5).

| Objek | Komponen / Setting |
|---|---|
| XR Origin | `Teleportation Provider` (Add Component). Tracking Origin Mode: **Floor**. |
| Camera Offset → Main Camera | Tag **MainCamera**. Near 0.05, Far 100. |
| Left Controller | `XR Controller (Action-Based)`, `XR Ray Interactor`, `XR Direct Interactor`, `XR Interactor Line Visual`, `Teleport Controller` (script project ini, lihat §5). |
| Right Controller | Sama seperti Left Controller. |

> Interaction Layer: buat layer baru **Teleport** (mis. Layer 8).
> Ray grab/UI: Interaction Layer Mask = **Default**.
> Ray teleport: Interaction Layer Mask = **Teleport** saja.

## 2. Lantai + Target Zone

| Objek | Komponen / Setting |
|---|---|
| Floor (Plane 12×12) | `Mesh Collider`, `Teleportation Area` (pilih Teleportation Provider dari XR Origin). Layer: **Teleport** + Default. Material: standard, roughness 0.9. |
| Target Ring | Torus / Ring mesh di posisi (0, 0.02, -2.2), material emissive hijau. |
| TargetZone (Empty, di atas ring) | `Box Collider` ukuran (1.2, 0.6, 1.2), **Is Trigger = true**. Script `TargetZone`: Required Object Id = `red-cube`, Settle Seconds = `0.25`. |

## 3. Objek Grabbable (3 buah + 1 prefab)

Buat 3 GameObject (Cube, Sphere, Cylinder), masing-masing:

| Komponen | Setting |
|---|---|
| Mesh + Material | Warna: merah / biru / kuning. |
| `Rigidbody` | Mass 1, Use Gravity ✓, Interpolate = Interpolate. |
| `Box/Sphere/Capsule Collider` | Sesuai bentuk. |
| `GrabbableObject` (script) | Object Id: `red-cube` / `blue-sphere` / `yellow-cylinder`. Movement Type: **Velocity Tracking**. Throw On Detach ✓. |

Prefab kubus tambahan: duplikat Cube → ubah warna ungu, Object Id `extra-cube`,
drag ke folder `Assets/Prefabs/` → assign ke `Extra Cube Prefab` di GameManager.

## 4. UI Panel (World Space)

| Objek | Komponen / Setting |
|---|---|
| Panel (Empty di (0, 1.5, -3.4)) | — |
| PanelBack (Cube, scale 3.2 × 1.0 × 0.05) | Material gelap. |
| Button RESET / COLOR / + CUBE | Cube (0.9 × 0.28 × 0.06) + `PanelButton` + `Box Collider` (Is Trigger ✓). Canvas + TextMeshPro sebagai child untuk label. |
| ScoreBoard (TextMeshPro, di (0, 2.5, -3.4)) | `ScoreBoardView`: Score Manager + Score Text di-assign. Format: `SCORE  {0} / {1}`. |

Wiring tombol (Inspector → PanelButton → On Pressed):
- RESET → `QuestRoomGameManager.ResetRoom()`
- COLOR → `QuestRoomGameManager.RandomizeColors()`
- \+ CUBE → `QuestRoomGameManager.SpawnExtraCube()`

## 5. TeleportController (per controller)

Pada masing-masing Controller, tambah script `TeleportController`:

| Field | Isi |
|---|---|
| Teleport Ray Interactor | Ray Interactor **kedua** di controller yang sama (duplikat ray grab, lalu ubah Interaction Layer Mask = **Teleport**, dan matikan Line Visual bawaan grab bila dobel). |
| Squeeze Action | `XRI Default Input Actions → Squeeze` (InputActionReference). |
| Teleport Layers | Layer **Teleport**. |

Alur: grip ditekan → ray teleport aktif → arahkan ke lantai → tekan
Trigger (Select) saat ray menyentuh TeleportationArea → provider teleport.

## 6. GameManager & Score

Buat Empty `GameManager` di scene:

| Field | Isi |
|---|---|
| Score Manager | GameObject dengan script `ScoreManager` (Target Score = 3). |
| Target Zone | Objek TargetZone dari §2. |
| Grabbables | Ketiga objek dari §3. |
| Extra Cube Prefab | Prefab dari §3. |
| Spawn Point | Empty di (-1.0, 0.2, -0.6). |
| Max Extra Cubes | 3. |

Wiring event (otomatis via `OnEnable` di GameManager — tidak perlu
Inspector): `TargetZone.OnTargetReached → GameManager.OnTargetReached`.

## 7. Lighting & Performance (Quest)

- Satu Directional Light (Realtime) + Hemisphere Light. Tidak ada light
  realtime tambahan.
- URP Asset: Shadow Map 2048, MSAA 4x (Quest), Render Scale 1.0.
- Target frame rate Quest: **72 fps** (Quest 2) — jaga draw call rendah:
  objek sedikit, material shared, tanpa post-processing berat.
- Locomotion: **teleport only** (tanpa smooth locomotion) untuk
  meminimalkan motion sickness.

## 8. Build (Quest / Android)

1. File → Build Settings → Platform **Android** → Switch Platform.
2. Tambah scene `QuestRoom` ke Scenes In Build.
3. Player Settings → XR: centang OpenXR; pastikan Oculus Touch Profile aktif.
4. Build And Run ke headset via USB (ADB) atau build APK lalu
   `adb install QuestRoom.apk`.
5. Alternatif tanpa headset: Build **Windows Standalone** + jalankan
   dengan **XR Device Simulator** (package `com.unity.xr.device-simulator`)
   untuk test interaksi pakai mouse/keyboard.
