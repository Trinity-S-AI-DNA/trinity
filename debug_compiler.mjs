import { readFileSync } from "node:fs";
import { loadCompiler } from "./apps/website/scripts/agents-from-specs.mjs";

const SITE = "/Users/playra/trinity/apps/website";
const WASM_PATH = join(SITE, "public", "t27", "t27_compiler.wasm");

const analyze = loadCompiler(readFileSync(WASM_PATH));
const text = readFileSync(join(SITE, "specs/policy/second_brain_index_law.t27"), "utf8");
const result = analyze(text);

console.log("ast kind:", result.ast.kind);
console.log("children count:", result.ast.children.length);
result.ast.children.forEach((c, i) => {
  console.log("child", i, "kind:", c.kind, "name:", c.name, "has callee:", !!c.callee);
  if (c.kind === "ExprCall") {
    console.log("  callee:", c.callee?.name);
    console.log("  arguments:", c.arguments?.length);
  }
});
