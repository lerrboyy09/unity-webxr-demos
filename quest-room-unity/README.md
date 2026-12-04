# Quest Room — Unity VR Project

Demo interaksi VR gaya Meta Quest: grab objek, teleport, UI ray-based,
dan misi skor. Dibangun mengikuti skill
**ELITE UNITY & VR/XR DEVELOPMENT ENGINEER**
(`~/workspace/custom-skills/elite-unity-vr-xr/SKILL.md`).

## Status — BACA DULU (jujur)

| Item | Status |
|---|---|
| Script C# (9 file, SOLID, XRI 2.5) | ✅ Ditulis, **belum dikompilasi** |
| Manifest package (Unity 2022.3 LTS) | ✅ Ditulis |
| Panduan setup scene (Inspector) | ✅ `Assets/Scenes/SCENE-SETUP.md` |
| Scene `.unity` | ❌ Belum dibuat — harus dibuat di Unity Editor |
| Build Quest (APK) / test di headset | ❌ Belum — tidak ada Unity Editor & headset di VM ini |
| Demo WebXR (alternatif yang SUDAH dites) | ✅ 10/10 tes fungsional lolos — `../webxr-demo/` |

**Kenapa Unity Editor tidak diinstal di VM ini:**
1. Aktivasi lisensi Unity Personal **wajib akun Unity ID** (login) —
   dilarang memakai kredensial Sayid; membuat akun baru tanpa izin juga
   tidak dilakukan.
2. VM tidak punya GPU dan RAM bebas hanya ~1,5 GB — Editor + build
   Android berat dan rawan OOM.
3. Tidak ada headset VR untuk test — hasil di headset tidak bisa
   diverifikasi dari sini.

Demo WebXR di `../webxr-demo/` mengimplementasikan desain interaksi
yang SAMA (grab, teleport, UI ray, skor) dan SUDAH dites otomatis
(10/10 lolos, ada screenshot bukti). Itu bukti konsep yang jalan,
sementara project Unity ini adalah versi production yang menunggu
Editor + headset untuk compile & test.

## Cara melanjutkan (di PC/laptop dengan Unity)

1. Instal **Unity Hub + Unity 2022.3 LTS** (free Personal).
2. Buka folder `quest-room-unity` sebagai project (atau copy
   `Assets/Scripts` + `Packages/manifest.json` ke project 3D (URP) baru).
3. Ikuti `Assets/Scenes/SCENE-SETUP.md` langkah demi langkah
   (±20 menit) untuk membangun scene `QuestRoom`.
4. Play di Editor dengan XR Device Simulator dulu, lalu Build Android
   (Quest) dan test di headset.
5. Lihat `../notes.md` untuk delivery format lengkap (11 poin),
   prosedur testing, dan known limitations.

## Isi project

```
quest-room-unity/
├── Packages/manifest.json          # XRI 2.5.4, OpenXR 1.9.1, URP 14, Input 1.7
├── Assets/
│   ├── Scripts/
│   │   ├── Score/                  # IScoreService, ScoreManager
│   │   ├── Interaction/            # GrabbableObject, TargetZone, TeleportController
│   │   ├── UI/                     # ScoreBoardView, PanelButton
│   │   ├── Game/                   # QuestRoomGameManager
│   │   └── Utils/                  # ObjectPool<T>
│   └── Scenes/SCENE-SETUP.md       # Panduan Inspector (scene dibuat di Editor)
└── README.md
```
