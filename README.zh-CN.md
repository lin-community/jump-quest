# JumpQuest（跳跃征途）

[English](README.md) | 简体中文

基于 **纯 Lin `>=0.22.0`** 构建的原创 Apache-2.0 零版权风险 2D 横版平台跳跃演示，包含以下核心特性：

- **60 Hz 确定性平台跳跃手感**：郊狼时间（Coyote Time）、跳跃缓冲（Jump Buffer）、可变跳跃高度、单向能量/木质桥板（`S + Space` 下落穿透）、瓦片地图碰撞、可收集**太阳晶核**与**棱镜爆能枪**强化道具。
- **迷你 Boss 竞技场**：在东部堡垒挑战悬浮的**宙盾核心哨卫**（环绕护盾、三向等离子弹幕预警与胜利信标）。
- **确定性幽灵回放（Ghost Replay）**：通过 `lin-community/replay` 录制/解码 `"LREP"` v1 二进制录像，实时在角色旁叠加半透明青色幽灵剪影与残影轨迹。
- **程序化像素美术与 8-bit 芯片音效**：黄昏天空堡垒多层视差滚动（`draw2d`）、角色动作状态机与挤压拉伸缓动（`anim`）、纯数学合成 SFX 与循环和弦 BGM（`audio` + `audio-mixer`）。
- **多端宿主分离**：纯核心根包 + `cmd/headless` 黄金 PNG / 指标 CLI + 隔离 `cmd/desktop`（`window@0.1.0`，零 SDL）+ `wasm32-none` 浏览器可玩端（`web/`）。

> 本仓库为独立展示项目，**不**注册至官方包索引 `linlang-dev/packages`。

## 纯 Lin 生态包串联矩阵

`src/core/` 下全部模拟与渲染代码均为 **100% 纯 Lin**（零 `std.ffi`、`core.ffi`、`@Extern`、`@Link`、`unsafe`、`std.process`、`curl` 或 `stty`）。

| 依赖包 | 职责 |
| :--- | :--- |
| `tilemap >=0.1.2` | 内嵌 `120x18` 正交 Tiled JSON 关卡（`solid`/`oneway`/`decor`/`objects`）与视口裁剪 |
| `anim >=0.1.2` | 挤压拉伸缓动曲线（`ApplyEasing`）与动画状态机补间 |
| `draw2d >=0.2.2` | `640x360` `RGBA8888` 像素画渲染、视差天空/山峦/拱桥、幽灵叠层与 `BlitRgbaBuffer` |
| `gui >=0.2.1` | 即时模式 `MidnightDark` 顶部 HUD 面板缓冲合成 |
| `font >=0.1.6` | 内嵌原创 Apache-2.0 像素轮廓 TrueType 字体（`hud_pixel.ttf`）与 `RasterWorkspace` |
| `text >=0.1.2` | 多线程端 `GlyphAtlas` 与 `LayoutText` HUD 标签渲染 |
| `audio >=0.1.8` | 程序化 8-bit 音效与循环芯片 BGM `AudioBuffer` 合成 |
| `audio-mixer >=0.1.3` | `44,100 Hz` 立体声混音（每帧 `735` 采样，开启软限幅防破音） |
| `input >=0.1.2` | 确定性键盘动作状态机 |
| `replay >=0.1.2` | `"LREP"` v1 600 帧二进制录制与幽灵影子回放 |
| `image >=0.2.3` | 无头黄金 PNG 编码与容差校验 |
| `window >=0.1.0` | 仅隔离于 `cmd/desktop/lin.toml`（零 SDL 依赖） |

## 快速验证

```bash
# 根纯包格式化、静态检查与单测/竞态检测
lin fetch .
lin fmt --check .
lin check --deny-warnings .
lin test --no-cache -v .
lin test --no-cache --race -v .

# 无头 600 帧确定性回放与黄金图回归校验
lin run cmd/headless -- --verify-golden

# 浏览器 WASM 构建与原生逐位哈希一致性烟测
lin build src/client --target wasm32-none -o web/site/build/engine.wasm
node tests/wasm_smoke.mjs

# 原生桌面端（window@0.1.0 与 Window.OpenMock 单测）
cd cmd/desktop
lin fetch .
lin fmt --check .
lin check --deny-warnings .
lin test --no-cache -v .
```

## 操作说明

| 按键 | 功能 |
| :--- | :--- |
| `A` / `D` 或 `Left` / `Right` | 左右移动 |
| `Space` / `W` / `Up` | 跳跃（支持可变高度、郊狼时间与跳跃缓冲） |
| `S` / `Down` + `Space` | 穿透下落单向平台 |
| `J` / `Z` / `X` / `F` | 发射棱镜爆能弹（拾取强化后可用） |
| `G` | 开关幽灵回放叠层 |
| `M` | 静音开关 |
| `P` | 暂停 / 继续 |

## 离线资产

- `assets/level_citadel.json`：原创 `120x18` 正交 Tiled JSON 关卡，含石台、铜柱、能量桥、巡逻机器人与 Boss 竞技场。
- `assets/hud_pixel.ttf`：自研 Apache-2.0 5×7 像素轮廓 TrueType 字体（覆盖 ASCII `0x20..0x7E`），零外网下载、零系统商业字体依赖。

## 已知限制与性能基线

- `text@0.1.2` 的 `GlyphAtlas` 依赖 `Channel[Bool]`（`wasm32-none` 暂不支持）；`src/core/hud_text_wasm.lin` 在无线程目标自动回退至 `font.RasterizeGlyphInto`。

历史基线，空闲单队列串行实测（`lin bench . --samples 5 --time 200ms`，`Lin 0.21.3`，`aarch64-macos`）：

| 基准项 | 优化前（Median / B/op / allocs） | 优化后（Median / +/- / Mean） | 优化后 B/op / allocs | 加速比 |
| :--- | :---: | :---: | :---: | :---: |
| `BenchStep600Frames` | `18.2 ms` / `22.5 KB` / `96` | `18.3 ms` / `0.4%` / `18.3 ms` | `22.5 KB` / `96` | `0.99x` |
| `BenchRenderFrame640x360` | `2.6 ms` / `70.3 KB` / `171` | `1.0 ms` / `0.1%` / `1.0 ms` | `338 B` / `13` | **`2.60x`** |
| `BenchReplayVerify600Frames` | `629.4 us` / `48.2 KB` / `640` | `628.5 us` / `0.2%` / `628.7 us` | `48.2 KB` / `640` | `1.00x` |

核心渲染优化：实例级静态天空渐变底图缓存（`WorldRenderer.skyBackdrop`，单次 `BlitRgbaBuffer`）、静态 `640x40` `gui.SoftwareSurface` HUD 顶栏缓存（`barReady`，消除每帧 `25,600` 次 `GetPixelU32`）、`HudTextRenderer` 持久缓存 `fonts: List[font.Font]` 与 24 槽 LRU 字形 quad 缓存（修复 `NewHudTextRenderer` 中 `var a = atlas` 包装拷贝），以及将 `>64B` 结构体字段外提至瓦片/实体内层循环之外。5 张黄金 PNG 保持逐字节完全一致，Native 与 `wasm32-none` 600 帧 `stateHash` 逐位一致（`0x1d80df1c12203748`）。
