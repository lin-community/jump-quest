/* jump-quest v0.1.0 — Theme toggle, clipboard, and 2D Platformer Physics & Coyote/Buffer Feel Explorer */
(() => {
  const root = document.documentElement;
  const isZh = root.lang === "zh-CN" || root.dataset.defaultLang === "zh";

  // 1. Theme toggle persisted in localStorage["lin-doc-theme"]
  const themeBtn = document.getElementById("themeBtn");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = root.dataset.theme === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      try {
        localStorage.setItem("lin-doc-theme", next);
      } catch {}
    });
  }

  // 2. Mobile navigation drawer
  const menuBtn = document.getElementById("menuBtn");
  const mainNav = document.getElementById("mainNav");
  if (menuBtn && mainNav) {
    menuBtn.addEventListener("click", () => {
      const open = menuBtn.getAttribute("aria-expanded") === "true";
      menuBtn.setAttribute("aria-expanded", String(!open));
      mainNav.classList.toggle("open", !open);
    });
    mainNav.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => {
        menuBtn.setAttribute("aria-expanded", "false");
        mainNav.classList.remove("open");
      });
    });
  }

  // 3. Clipboard helper with fallback
  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {}
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {}
    document.body.removeChild(ta);
    return ok;
  }

  function flashButton(btn, doneLabel) {
    const labelEl = btn.querySelector("[data-copy-label]") || btn;
    const prev = labelEl.textContent;
    labelEl.textContent = doneLabel;
    btn.classList.add("copied");
    setTimeout(() => {
      labelEl.textContent = prev;
      btn.classList.remove("copied");
    }, 1500);
  }

  const copiedText = isZh ? "已复制" : "Copied";

  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const txt = btn.getAttribute("data-copy") || "";
      if (await copyText(txt)) flashButton(btn, copiedText);
    });
  });

  document.querySelectorAll("[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-copy-target");
      const el = id ? document.getElementById(id) : null;
      if (el && (await copyText(el.textContent || ""))) {
        flashButton(btn, copiedText);
      }
    });
  });

  // 4. Interactive Showcase Proof Block: 2D Platformer Physics & Coyote/Buffer Feel Explorer
  const expRoot = document.getElementById("physicsExplorer");
  if (!expRoot) return;

  const TILE = 24;
  const MOVE_SPEED = 148.0;
  const MAX_FALL = 380.0;
  const JUMP_CUT_MULT = 0.48;

  const els = {
    gravity: document.getElementById("phyGravity"),
    jumpVy: document.getElementById("phyJumpVy"),
    coyote: document.getElementById("phyCoyote"),
    buffer: document.getElementById("phyBuffer"),
    fps: document.getElementById("phyFps"),
    gravityVal: document.getElementById("valGravity"),
    jumpVyVal: document.getElementById("valJumpVy"),
    coyoteVal: document.getElementById("valCoyote"),
    bufferVal: document.getElementById("valBuffer"),
    fpsVal: document.getElementById("valFps"),
    svg: document.getElementById("phySvg"),
    apex: document.getElementById("outApex"),
    apexSub: document.getElementById("outApexSub"),
    airtime: document.getElementById("outAirtime"),
    airtimeSub: document.getElementById("outAirtimeSub"),
    reach: document.getElementById("outReach"),
    reachSub: document.getElementById("outReachSub"),
    coyoteOut: document.getElementById("outCoyote"),
    coyoteSub: document.getElementById("outCoyoteSub"),
    bufferOut: document.getElementById("outBuffer"),
    bufferSub: document.getElementById("outBufferSub"),
    shortOut: document.getElementById("outShort"),
    shortSub: document.getElementById("outShortSub"),
    badges: document.getElementById("phyBadges"),
    codeOut: document.getElementById("phyCodeOut"),
    presets: Array.from(expRoot.querySelectorAll("[data-preset]")),
  };

  // Presets grounded in src/core/config.lin defaults
  const PRESETS = {
    citadel: { gravity: 780, jumpVy: 298, coyote: 6, buffer: 7, fps: 60 },
    tight: { gravity: 1080, jumpVy: 340, coyote: 4, buffer: 5, fps: 60 },
    floaty: { gravity: 540, jumpVy: 270, coyote: 9, buffer: 9, fps: 60 },
    highhz: { gravity: 780, jumpVy: 298, coyote: 12, buffer: 14, fps: 120 },
  };

  function simulateJump(gravity, jumpSpeed, fps, shortHop) {
    const dt = 1.0 / fps;
    let x = 0;
    let y = 0;
    let vy = -jumpSpeed;
    let maxH = 0;
    let apexIdx = 0;
    const pts = [{ x: 0, y: 0, vy }];
    const cutStep = Math.max(2, Math.round(fps * 0.05)); // ~3 frames at 60 Hz

    for (let step = 1; step <= fps * 4; step++) {
      if (shortHop && step === cutStep && vy < -60.0) {
        vy = vy * JUMP_CUT_MULT;
      }
      vy = Math.min(MAX_FALL, Math.max(-600.0, vy + gravity * dt));
      x += MOVE_SPEED * dt;
      y += vy * dt;
      if (-y > maxH) {
        maxH = -y;
        apexIdx = pts.length;
      }
      if (y >= 0 && step > 1) {
        const prev = pts[pts.length - 1];
        const dy = y - prev.y;
        const frac = dy > 0 ? (0 - prev.y) / dy : 1;
        const landX = prev.x + (x - prev.x) * frac;
        pts.push({ x: landX, y: 0, vy });
        return {
          pts,
          apexH: maxH,
          apexPt: pts[apexIdx],
          reachX: landX,
          frames: step,
          timeMs: (step - 1 + frac) * dt * 1000,
          landVy: vy,
        };
      }
      pts.push({ x, y, vy });
    }
    return {
      pts,
      apexH: maxH,
      apexPt: pts[apexIdx],
      reachX: x,
      frames: pts.length - 1,
      timeMs: (pts.length - 1) * dt * 1000,
      landVy: vy,
    };
  }

  function renderSvg(full, shortSim, coyotePx, bufferPx) {
    const W = 560;
    const H = 220;
    const padL = 78;
    const groundY = 178;
    const scaleX = Math.min(2.15, (W - padL - 28) / Math.max(180, full.reachX + coyotePx + 24));
    const scaleY = Math.min(1.65, (groundY - 26) / Math.max(72, full.apexH + 16));
    const takeX = padL + coyotePx * scaleX;

    const toPath = (pts) =>
      pts
        .map((p, i) => {
          const sx = (takeX + p.x * scaleX).toFixed(1);
          const sy = (groundY + p.y * scaleY).toFixed(1);
          return `${i === 0 ? "M" : "L"}${sx},${sy}`;
        })
        .join(" ");

    const fullPath = toPath(full.pts);
    const shortPath = toPath(shortSim.pts);
    const apexX = (takeX + full.apexPt.x * scaleX).toFixed(1);
    const apexY = (groundY + full.apexPt.y * scaleY).toFixed(1);
    const landX = takeX + full.reachX * scaleX;
    const bufW = Math.min(landX - takeX, Math.max(6, bufferPx * scaleX));
    const coyW = Math.max(4, coyotePx * scaleX);

    // Tile gridlines (24 px vertical increments)
    let gridLines = "";
    for (let t = 1; t <= 4; t++) {
      const gy = groundY - t * TILE * scaleY;
      if (gy < 18) break;
      gridLines += `<line x1="16" y1="${gy.toFixed(1)}" x2="${W - 14}" y2="${gy.toFixed(1)}" stroke="#1e3a4c" stroke-dasharray="4 4"/>`;
      gridLines += `<text x="20" y="${(gy - 4).toFixed(1)}" fill="#6d92a8" font-family="monospace" font-size="10">${t}t (${t * TILE}px)</text>`;
    }

    const lblLedge = isZh ? "起跳台" : "Ledge";
    const lblCoyote = isZh ? "郊狼区" : "Coyote";
    const lblBuffer = isZh ? "落地缓冲" : "Buffer";

    els.svg.innerHTML = `
      ${gridLines}
      <line x1="16" y1="${groundY}" x2="${W - 14}" y2="${groundY}" stroke="#334155" stroke-width="1.5"/>
      <!-- Launch ledge -->
      <rect x="16" y="${groundY}" width="${padL - 16}" height="32" fill="#334155"/>
      <rect x="16" y="${groundY}" width="${padL - 16}" height="6" fill="#10B981"/>
      <text x="22" y="${groundY + 21}" fill="#94a3b8" font-family="monospace" font-size="10">${lblLedge}</text>
      <!-- Coyote forgiveness overhang -->
      <rect x="${padL}" y="${groundY}" width="${coyW.toFixed(1)}" height="7" rx="2" fill="#fbbf24" fill-opacity="0.88"/>
      <text x="${padL}" y="${groundY + 21}" fill="#fbbf24" font-family="monospace" font-size="10">${lblCoyote} +${coyotePx.toFixed(0)}px</text>
      <!-- Landing jump-buffer zone -->
      <rect x="${(landX - bufW).toFixed(1)}" y="${groundY - 7}" width="${bufW.toFixed(1)}" height="7" rx="2" fill="#34d399" fill-opacity="0.88"/>
      <text x="${Math.min(W - 86, landX - bufW).toFixed(1)}" y="${groundY + 21}" fill="#34d399" font-family="monospace" font-size="10">${lblBuffer}</text>
      <!-- Short-hop dashed arc -->
      <path d="${shortPath}" fill="none" stroke="#94a3b8" stroke-width="2" stroke-dasharray="5 4"/>
      <!-- Full-jump cyan arc -->
      <path d="${fullPath}" fill="none" stroke="#22d3ee" stroke-width="3" stroke-linecap="round"/>
      <!-- Apex marker -->
      <line x1="${apexX}" y1="${apexY}" x2="${apexX}" y2="${groundY}" stroke="#38bdf8" stroke-opacity="0.45" stroke-dasharray="3 3"/>
      <circle cx="${apexX}" cy="${apexY}" r="5" fill="#22d3ee" stroke="#060e14" stroke-width="2"/>
      <text x="${Math.min(W - 115, Number(apexX) + 8).toFixed(1)}" y="${Math.max(20, Number(apexY) - 6).toFixed(1)}" fill="#e2f4fb" font-family="monospace" font-size="11" font-weight="700">${full.apexH.toFixed(1)}px (${(full.apexH / TILE).toFixed(2)}t)</text>
      <!-- Takeoff and landing dots -->
      <circle cx="${takeX.toFixed(1)}" cy="${groundY}" r="4" fill="#fbbf24"/>
      <circle cx="${landX.toFixed(1)}" cy="${groundY}" r="4" fill="#34d399"/>
    `;
  }

  function update() {
    const gravity = Number(els.gravity.value);
    const jumpSpeed = Number(els.jumpVy.value);
    const coyote = Number(els.coyote.value);
    const buffer = Number(els.buffer.value);
    const fps = Number(els.fps.value);
    const dt = 1.0 / fps;
    const dtMs = dt * 1000;

    els.gravityVal.textContent = `${gravity} px/s²`;
    els.jumpVyVal.textContent = `-${jumpSpeed} px/s`;
    els.coyoteVal.textContent = `${coyote} f (${(coyote * dtMs).toFixed(1)} ms)`;
    els.bufferVal.textContent = `${buffer} f (${(buffer * dtMs).toFixed(1)} ms)`;
    els.fpsVal.textContent = `${fps} Hz (${dtMs.toFixed(2)} ms)`;

    const full = simulateJump(gravity, jumpSpeed, fps, false);
    const shortSim = simulateJump(gravity, jumpSpeed, fps, true);
    const coyoteMs = coyote * dtMs;
    const coyotePx = MOVE_SPEED * (coyote * dt);
    const bufferMs = buffer * dtMs;
    const bufferPx = MOVE_SPEED * (buffer * dt);
    const bufferDropPx = Math.max(0, full.landVy * (buffer * dt) - 0.5 * gravity * Math.pow(buffer * dt, 2));

    renderSvg(full, shortSim, coyotePx, bufferPx);

    const tileUnit = isZh ? "格 (24px)" : "tiles (24px)";
    const frameUnit = isZh ? "帧" : "frames";
    els.apex.textContent = `${full.apexH.toFixed(1)} px`;
    els.apexSub.textContent = `${(full.apexH / TILE).toFixed(2)} ${tileUnit}`;
    els.airtime.textContent = `${full.timeMs.toFixed(0)} ms`;
    els.airtimeSub.textContent = `${full.frames} ${frameUnit} @ ${fps} Hz`;
    els.reach.textContent = `${full.reachX.toFixed(1)} px`;
    els.reachSub.textContent = `${(full.reachX / TILE).toFixed(2)} ${tileUnit}`;
    els.coyoteOut.textContent = `${coyoteMs.toFixed(1)} ms`;
    els.coyoteSub.textContent = `+${coyotePx.toFixed(1)} px ${isZh ? "悬空容错" : "off-ledge"}`;
    els.bufferOut.textContent = `${bufferMs.toFixed(1)} ms`;
    els.bufferSub.textContent = `~${bufferDropPx.toFixed(1)} px ${isZh ? "落地前预输入" : "pre-land"}`;
    els.shortOut.textContent = `${shortSim.apexH.toFixed(1)} px`;
    els.shortSub.textContent = `${((shortSim.apexH / Math.max(1, full.apexH)) * 100).toFixed(0)}% ${isZh ? "满跳高度 (cut 0.48)" : "of full (cut 0.48)"}`;

    const isDefault =
      gravity === 780 && jumpSpeed === 298 && coyote === 6 && buffer === 7 && fps === 60;
    const pills = [
      {
        cls: isDefault ? "" : "amber",
        text: isDefault
          ? isZh
            ? "匹配 config.lin 默认值 · 0x1d80df1c12203748"
            : "Matches config.lin defaults · 0x1d80df1c12203748"
          : isZh
          ? "自定义手感预览（黄金哈希需默认参数）"
          : "Custom feel preview (golden hash uses defaults)",
      },
      { cls: "cyan", text: `FIXED_DT = ${dtMs.toFixed(2)} ms` },
      { cls: "", text: `PLAYER AABB 14×20 px` },
    ];
    els.badges.innerHTML = pills
      .map((p) => `<span class="posture-badge ${p.cls}">${p.text}</span>`)
      .join("");

    els.codeOut.textContent = [
      `// src/core/config.lin — fixed-step platformer tuning`,
      `pub const FIXED_FPS: I64 = ${fps}`,
      `pub const FIXED_DT_SEC: F64 = 1.0 / ${fps}.0`,
      `pub const GRAVITY: F64 = ${gravity}.0`,
      `pub const JUMP_VELOCITY: F64 = -${jumpSpeed}.0`,
      `pub const JUMP_CUT_MULT: F64 = 0.48`,
      `pub const COYOTE_FRAMES: I64 = ${coyote}`,
      `pub const JUMP_BUFFER_FRAMES: I64 = ${buffer}`,
      ``,
      `# Verify 600-frame determinism + 5 golden PNGs locally:`,
      `lin run cmd/headless -- --verify-golden`,
    ].join("\n");
  }

  els.presets.forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = PRESETS[btn.dataset.preset];
      if (!p) return;
      els.gravity.value = String(p.gravity);
      els.jumpVy.value = String(p.jumpVy);
      els.coyote.value = String(p.coyote);
      els.buffer.value = String(p.buffer);
      els.fps.value = String(p.fps);
      els.presets.forEach((b) => b.classList.toggle("active", b === btn));
      update();
    });
  });

  [els.gravity, els.jumpVy, els.coyote, els.buffer, els.fps].forEach((input) => {
    input.addEventListener("input", () => {
      els.presets.forEach((b) => b.classList.remove("active"));
      update();
    });
  });

  update();
})();
