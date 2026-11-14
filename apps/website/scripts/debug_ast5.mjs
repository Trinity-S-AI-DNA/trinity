import { readFileSync } from "node:fs";
import { join } from "node:path";

const SITE = "/Users/playra/trinity/apps/website";
const WASM_PATH = join(SITE, "public", "t27", "t27_compiler.wasm");

const loader = await import("./agents-from-specs.mjs");
const analyze = loader.loadCompiler(readFileSync(WASM_PATH));
console.log("analyze type:", typeof analyze);
console.log("analyze keys:", Object.keys(analyze));

// Try calling different properties
for (const key of Object.keys(analyze)) {
  try {
    const val = analyze[key];
    if (typeof val === 'function') {
      console.log(`analyze.${key} is a function`);
    } else {
      console.log(`analyze.${key} type:`, typeof val);
    }
  } catch(e) {
    console.log(`analyze.${key} error:`, e.message.substring(0, 50));
  }
}
