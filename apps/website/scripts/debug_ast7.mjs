import { readFileSync } from "node:fs";
import { join } from "node:path";

const SITE = "/Users/playra/trinity/apps/website";
const WASM_PATH = join(SITE, "public", "t27", "t27_compiler.wasm");

const loader = await import("./agents-from-specs.mjs");
const analyze = await loader.loadCompiler(readFileSync(WASM_PATH));
console.log("analyze type:", typeof analyze);
console.log("own property names:");
console.log(Object.getOwnPropertyNames(analyze));
console.log("---");

// Try calling it as a function
try {
  const result = analyze(readFileSync(join(SITE, "specs/widgets/second-brain-view-logic.t27"), "utf8"));
  console.log("result type:", typeof result);
  console.log("result keys:", Object.keys(result || {}));
  
  if (result && result.ast) {
    console.log("ast kind:", result.ast.kind);
    console.log("ast children count:", result.ast.children.length);
    // Look at first few children
    result.ast.children.slice(0, 5).forEach((c, i) => {
      console.log(`child ${i} kind:`, c.kind);
      if (c.kind === 'ExprCall') {
        console.log("  callee:", c.callee);
        console.log("  arguments:", c.arguments);
        console.log("  callee.name:", c.callee?.name);
      }
      if (c.kind === 'FnDecl') {
        console.log("  fnName:", c.name);
        console.log("  children count:", c.children?.length);
        c.children?.forEach((child, j) => {
          console.log(`    child ${j} kind:`, child.kind);
          if (child.kind === 'ExprCall') {
            console.log("      callee:", child.callee);
            console.log("      callee.name:", child.callee?.name);
          }
        });
      }
    });
  }
} catch(e) {
  console.log("Error calling analyze:", e.message);
}
