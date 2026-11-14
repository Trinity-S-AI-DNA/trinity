import { readFileSync } from "node:fs";
import { join } from "node:path";

const SITE = "/Users/playra/trinity/apps/website";
const WASM_PATH = join(SITE, "public", "t27", "t27_compiler.wasm");

const loader = await import("./agents-from-specs.mjs");
const analyze = loader.loadCompiler(readFileSync(WASM_PATH));
console.log("analyze constructor name:", analyze.constructor.name);
console.log("own property names:");
console.log(Object.getOwnPropertyNames(analyze));
console.log("---");
console.log("property descriptors:");
for (const key of Object.getOwnPropertyNames(analyze)) {
  console.log(key, ":", Object.getOwnPropertyDescriptor(analyze, key));
}
