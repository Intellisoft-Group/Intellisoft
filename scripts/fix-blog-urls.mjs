import fs from "fs";
import path from "path";

const root = path.join(process.cwd(), "content", "blog");

function walk(dir, acc = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, acc);
    else if (e.name.endsWith(".json")) acc.push(p);
  }
  return acc;
}

const files = walk(root);
let changed = 0;
for (const f of files) {
  const s = fs.readFileSync(f, "utf8");
  const n = s
    .replace(/\/get-a-quote\.html/gi, "/enquiry")
    .replace(/\/get-a-quote(?=["'#?\s])/gi, "/enquiry")
    .replace(/\/services\.html/gi, "/services")
    .replace(/\/projects\.html/gi, "/projects");
  if (n !== s) {
    fs.writeFileSync(f, n);
    changed++;
  }
}
console.log(`updated ${changed} of ${files.length}`);
