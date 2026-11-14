import { readFileSync } from "node:fs";

const SITE = "/Users/playra/trinity/apps/website";
const specFile = `${SITE}/specs/widgets/second-brain-view-logic.t27`;
const text = readFileSync(specFile, "utf8");

// Simple parser to look at the .t27 file structure around lines 69/71/72
const lines = text.split('\n');
console.log("Lines 68-75:");
for (let i = 67; i < 75 && i < lines.length; i++) {
  console.log(`${i+1}: ${lines[i]}`);
}
