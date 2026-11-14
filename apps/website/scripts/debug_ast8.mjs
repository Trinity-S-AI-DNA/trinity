import { readFileSync } from "node:fs";
import { join } from "node:path";

const SITE = "/Users/playra/trinity/apps/website";
const WASM_PATH = join(SITE, "public", "t27", "t27_compiler.wasm");

const loader = await import("./agents-from-specs.mjs");
const analyze = await loader.loadCompiler(readFileSync(WASM_PATH));
const text = readFileSync(join(SITE, "specs/widgets/second-brain-view-logic.t27"), "utf8");
const result = analyze(text);

const ast = result.ast;
console.log("All children (first 50):");
ast.children.forEach((c, i) => {
  console.log(`child ${i} kind: ${c.kind}`);
  if (c.kind === 'FnDecl') {
    console.log(`  fnName: ${c.name}`);
    c.children?.forEach((child, j) => {
      console.log(`    child ${j} kind: ${child.kind}`);
      if (child.kind === 'ExprCall') {
        console.log("      callee:", child.callee);
        console.log("      callee.name:", child.callee?.name);
        console.log("      arguments:", child.arguments?.map(a => a.type || a.name || a.value));
      }
      if (child.kind === 'ExprReturn') {
        console.log("      argument kind:", child.argument?.kind);
      }
    });
  }
  if (c.kind === 'ExprCall') {
    console.log(`  ExprCall at top level ${i}: callee.name = ${c.callee?.name}`);
  }
});
