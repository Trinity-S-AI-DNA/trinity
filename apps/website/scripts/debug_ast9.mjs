import { readFileSync } from "node:fs";
import { join } from "node:path";

const SITE = "/Users/playra/trinity/apps/website";
const WASM_PATH = join(SITE, "public", "t27", "t27_compiler.wasm");

const loader = await import("./agents-from-specs.mjs");
const analyze = await loader.loadCompiler(readFileSync(WASM_PATH));
const result = analyze(readFileSync(join(SITE, "specs/widgets/second-brain-view-logic.t27"), "utf8"));

const ast = result.ast;

function findExprCalls(node, depth = 0) {
  if (!node || typeof node !== 'object') return;
  if (node.kind === 'ExprCall') {
    console.log(`${'  '.repeat(depth)}ExprCall found: callee.name = ${node.callee?.name}, args = ${node.arguments?.length}`);
  }
  // Recurse into children if they exist
  if (node.children) {
    node.children.forEach(child => findExprCalls(child, depth + 1));
  }
  // Recurse into other properties
  for (const key of Object.keys(node)) {
    if (key !== 'kind' && key !== 'children') {
      const val = node[key];
      if (Array.isArray(val)) {
        val.forEach(item => findExprCalls(item, depth + 1));
      } else if (val && typeof val === 'object') {
        findExprCalls(val, depth + 1);
      }
    }
  }
}

findExprCalls(ast);
