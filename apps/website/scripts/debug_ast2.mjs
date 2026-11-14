import { readFileSync } from "node:fs";
import { join } from "node:path";
import { loadCompiler } from "./agents-from-specs.mjs";

const SITE = "/Users/playra/trinity/apps/website";
const WASM_PATH = join(SITE, "public", "t27", "t27_compiler.wasm");

const analyze = loadCompiler(readFileSync(WASM_PATH));
const text = readFileSync(join(SITE, "specs/widgets/second-brain-view-logic.t27"), "utf8");
const result = analyze(text);

const ast = result.ast;
console.log("Full AST structure (first 2000 chars):");
console.log(JSON.stringify(ast, null, 2).substring(0, 2000));
