# 3D & Sprite Asset Pipelines (`assets/`)

This project currently uses **four coordinated asset pipelines**:

1. **Baked `0 A.D.` Animated Crowds (`figs/` + `js/figs.js`)** — Primary infantry, cavalry, beasts, crews, and classic war machines.
2. **Custom Procedural PBR Rigs (`js/models3d.js`, `js/models3d_t1.js`, `js/models3d_t3.js`)** — 31 hard-surface centerpieces, artillery, war engines, chariots, and weapon teams (paired with animated `0 A.D.` crews and pulling steeds in `js/view.js`).
3. **Painted Sculpted GLB (`assets/units/stanford-dragon-ref.glb` via `js/models3d_miao_ying.js`)** — High-detail 76k-vertex sculpted Eastern dragon for Miao Ying.
4. **Tier 2 Painted Portraits (`assets/sprites/*.png` via `js/unitAssets.js`)** — 2D dark-fantasy unit badges for Army Builder & HUD cards.

## Optional Drop-In External `.glb` Models (`assets/models/`)
Place sculpted or rigged **`.glb`** files here and set `"enabled": true` for the matching entry in [`../manifest.json`](../manifest.json):
- **Compression:** Optional **Draco** mesh compression (`three@0.147.0` decoder path configured automatically).
- **Facing:** Forward = **`+Z`** (adjust `"yaw"` in `manifest.json` if needed).
- **Grounding & Scale:** `src/world.js` computes real `Box3` bounds, scales to `targetHeight`, and grounds the pivot to **`y = 0`**.
- **Materials & Tone Mapping:** Standard PBR Metallic-Roughness with `PMREMGenerator` environment lighting and `ACESFilmicToneMapping`.
