import fs from "node:fs";
import path from "node:path";

const WASM_PATH = path.resolve("web/site/build/engine.wasm");
const METRICS_PATH = path.resolve("out/metrics.json");
const FRAMES = 600;

function u64Hex(lo, hi) {
  const v = (BigInt(hi >>> 0) << 32n) | BigInt(lo >>> 0);
  return "0x" + v.toString(16).padStart(16, "0");
}

function feedDemoScript(ex, f) {
  if (f === 0) ex.SetKey(68, 1); // right down
  if (f === 18 || f === 68 || f === 118 || f === 176 || f === 240 || f === 300 || f === 365 || f === 430 || f === 495 || f === 545) {
    ex.SetKey(32, 1); // jump down
  }
  if (f === 34 || f === 86 || f === 134 || f === 194 || f === 258 || f === 318 || f === 383 || f === 448 || f === 511 || f === 560) {
    ex.SetKey(32, 0); // jump up
  }
  if (f === 145 || f === 215 || f === 280 || f === 340 || f === 410 || f === 470 || f === 525) {
    ex.SetKey(74, 1); // fire down
  }
  if (f === 160 || f === 230 || f === 295 || f === 355 || f === 425 || f === 485 || f === 540) {
    ex.SetKey(74, 0); // fire up
  }
  if (f === 520) {
    ex.SetKey(68, 0);
    ex.SetKey(65, 1);
  }
  if (f === 548) {
    ex.SetKey(65, 0);
    ex.SetKey(68, 1);
  }
}

async function main() {
  if (!fs.existsSync(WASM_PATH)) {
    throw new Error(`Missing WASM build: ${WASM_PATH}`);
  }
  const bytes = fs.readFileSync(WASM_PATH);
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const ex = instance.exports;

  const ok = ex.Init(1);
  if (ok !== 1) throw new Error("WASM Init(1) failed");

  for (let f = 0; f < FRAMES; f++) {
    feedDemoScript(ex, f);
    ex.Tick();
  }
  const hashHex = u64Hex(ex.StateHashLo(), ex.StateHashHi());
  const frameIdx = ex.FrameIndex();
  const score = ex.Score();
  const gems = ex.Gems();
  console.log(`WASM frame=${frameIdx} score=${score} gems=${gems} stateHash=${hashHex}`);

  if (frameIdx !== FRAMES) {
    throw new Error(`Expected frame=${FRAMES}, got ${frameIdx}`);
  }
  if (score <= 0) {
    throw new Error(`Expected positive score, got ${score}`);
  }

  ex.Render();
  const rgbaPtr = ex.RgbaPtr();
  if (rgbaPtr <= 0) throw new Error("RgbaPtr returned 0");

  if (fs.existsSync(METRICS_PATH)) {
    const metrics = JSON.parse(fs.readFileSync(METRICS_PATH, "utf8"));
    const nativeHash = metrics.stateHash;
    console.log(`Native stateHash=${nativeHash}`);
    if (hashHex !== nativeHash) {
      throw new Error(`StateHash mismatch! WASM=${hashHex} Native=${nativeHash}`);
    }
    console.log("PASS: WASM32 and Native 600-frame stateHash match bit-for-bit!");
  } else {
    console.log("NOTE: out/metrics.json not found; skipping native hash comparison.");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
