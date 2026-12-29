# JumpQuest

English | [简体中文](README.zh-CN.md)

An original, Apache-2.0 zero-copyright-risk 2D side-scrolling platformer built in **pure Lin `>=0.22.0`**, featuring:

- Crisp **60 Hz deterministic platforming**: coyote time, jump buffering, variable jump height, one-way bridge platforms (with `S + Space` drop-through), tilemap collision, collectible **Sun Gems**, and the **Prism Blaster** power-up.
- **Mini-Boss Arena**: face the hovering **Aegis Core Sentinel** with orbiting shield nodes, telegraphed 3-way plasma spreads, and an exit victory beacon.
- **Deterministic Ghost Replay**: record and replay `"LREP"` v1 input streams via `lin-community/replay` and render a live translucent Ghost silhouette trail beside the player.
- **Procedural Pixel-Art & Chiptune Audio**: twilight **Sky Citadel** parallax layers (`draw2d`), animated runner state machine (`anim`), and procedural 8-bit chiptune SFX + looping arpeggio BGM (`audio` + `audio-mixer`).
- **Multi-Target Host Architecture**: pure root library + `cmd/headless` golden PNG/metrics CLI + isolated `cmd/desktop` (`window@0.1.0`, zero SDL) + `wasm32-none` browser build (`web/`).

> This repository is a standalone showcase and is **not** registered in `linlang-dev/packages`.

## Pure-Lin Package Matrix

All simulation and rendering code under `src/core/` is **100% pure Lin** (zero `std.ffi`, `core.ffi`, `@Extern`, `@Link`, `unsafe`, `std.process`, `curl`, or `stty`).

| Package | Role |
| :--- | :--- |
| `tilemap >=0.1.2` | Embedded `120x18` orthogonal Tiled JSON (`solid`, `oneway`, `decor`, `objects`) & viewport culling |
| `anim >=0.1.2` | Squash/stretch easing (`ApplyEasing`) & animation state machine tweens |
| `draw2d >=0.2.2` | `640x360` `RGBA8888` pixel-art renderer, parallax sky/hills/arches, ghost overlay & `BlitRgbaBuffer` |
| `gui >=0.2.1` | Immediate-mode `MidnightDark` top HUD bar surface composited onto the viewport |
| `font >=0.1.6` | Embedded Apache-2.0 pixel-block TrueType font (`hud_pixel.ttf`) via `RasterWorkspace` |
| `text >=0.1.2` | `GlyphAtlas` & `LayoutText` HUD badge rasterization on threaded targets |
| `audio >=0.1.8` | Procedural 8-bit SFX & looping chiptune BGM `AudioBuffer` synthesis |
| `audio-mixer >=0.1.3` | `44,100 Hz` stereo real-time mixer (`735` frames/tick, soft clip enabled) |
| `input >=0.1.2` | Deterministic keyboard action-state machine |
| `replay >=0.1.2` | `"LREP"` v1 600-frame binary recording & Ghost Replay shadow runner |
| `image >=0.2.3` | Headless golden PNG encoding & verification |
| `window >=0.1.0` | Isolated in `cmd/desktop/lin.toml` only (zero SDL) |

## Quick Start

```bash
# Root pure package checks & tests
lin fetch .
lin fmt --check .
lin check --deny-warnings .
lin test --no-cache -v .
lin test --no-cache --race -v .

# Headless 600-frame demo replay + golden PNG verification
lin run cmd/headless -- --verify-golden

# Browser WASM build + bit-for-bit parity check
lin build src/client --target wasm32-none -o web/site/build/engine.wasm
node tests/wasm_smoke.mjs

# Native desktop runner (window@0.1.0 + Window.OpenMock tests)
cd cmd/desktop
lin fetch .
lin fmt --check .
lin check --deny-warnings .
lin test --no-cache -v .
```

## Controls

| Key | Action |
| :--- | :--- |
| `A` / `D` or `Left` / `Right` | Run |
| `Space` / `W` / `Up` | Jump (variable height; coyote + buffered) |
| `S` / `Down` + `Space` | Drop through one-way platform |
| `J` / `Z` / `X` / `F` | Fire Prism Blaster (after pickup) |
| `G` | Toggle Ghost Replay overlay |
| `M` | Toggle audio mute |
| `P` | Pause / Resume |

## Offline Assets

- `assets/level_citadel.json`: original `120x18` orthogonal Tiled JSON level with stone terraces, copper pedestals, energy bridges, enemies, and boss arena.
- `assets/hud_pixel.ttf`: self-authored Apache-2.0 5×7 pixel-block TrueType font covering printable ASCII (`0x20..0x7E`). Zero external font files and zero network downloads.

## Known Limitations & Performance Baselines

- `text@0.1.2` `GlyphAtlas` requires `Channel[Bool]` (unavailable on `wasm32-none`); `src/core/hud_text_wasm.lin` falls back cleanly to `font.RasterizeGlyphInto` on non-threaded targets.

Historical baseline measured via idle single-queue serial runs (`lin bench . --samples 5 --time 200ms`) on `Lin 0.21.3` (`aarch64-macos`):

| Benchmark | Before (Median / B/op / allocs) | After (Median / +/- / Mean) | After B/op / allocs | Speedup |
| :--- | :---: | :---: | :---: | :---: |
| `BenchStep600Frames` | `18.2 ms` / `22.5 KB` / `96` | `18.3 ms` / `0.4%` / `18.3 ms` | `22.5 KB` / `96` | `0.99x` |
| `BenchRenderFrame640x360` | `2.6 ms` / `70.3 KB` / `171` | `1.0 ms` / `0.1%` / `1.0 ms` | `338 B` / `13` | **`2.60x`** |
| `BenchReplayVerify600Frames` | `629.4 us` / `48.2 KB` / `640` | `628.5 us` / `0.2%` / `628.7 us` | `48.2 KB` / `640` | `1.00x` |

Key render-path wins: instance-owned static sky-gradient backdrop cache (`WorldRenderer.skyBackdrop`, single `BlitRgbaBuffer`), cached static `640x40` `gui.SoftwareSurface` HUD backing bar (`barReady`, removing `25,600` `GetPixelU32`/frame), persistent `fonts: List[font.Font]` + 24-entry LRU quad cache in `HudTextRenderer` (fixing `var a = atlas` wrapper copy in `NewHudTextRenderer`), and hoisted `>64B` struct fields outside tight tile/entity loops. All 5 golden PNGs remain byte-for-byte identical, and Native vs `wasm32-none` 600-frame `stateHash` matches bit-for-bit (`0x1d80df1c12203748`).
