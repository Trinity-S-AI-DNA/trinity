import { readFileSync } from "node:fs";
import { join } from "node:path";

const SITE = "/Users/playra/trinity/apps/website";
const WASM_PATH = join(SITE, "public", "t27", "t27_compiler.wasm");

const loader = await import("./agents-from-specs.mjs");
console.log("Module keys:", Object.keys(loader));
if (loader.loadCompiler) {
  const analyze = loader.loadCompiler(readFileSync(WASM_PATH));
  console.log("analyze type:", typeof analyze);
  console.log("analyze keys:", Object.keys(analyze));
  
  const text = readFileSync(join(SITE, "specs/widgets/second-brain-view-logic.t27"), "utf8");
  const result = analyze(text);
  console.log("result type:", typeof result);
  console.log("result keys:", Object.keys(result || {}));
  
  if (result && result.ast) {
    console.log("ast kind:", result.ast.kind);
    console.log("ast children count:", result.ast.children.length);
    // Look at first few children
    result.ast.children.slice(0, 3).forEach((c, i) => {
      console.log(`child ${i} kind:`, c.kind);
      if (c.kind === 'ExprCall') {
        console.log("  callee:", c.callee);
        console.log("  arguments:", c.arguments);
        console.log("  callee.name:", c.callee?.name);
      }
    });
  }
}
