import fs from "node:fs";
import path from "node:path";

const root = path.resolve("content/location-pages");
const apply = process.argv.includes("--apply");

const replacements = [
  [
    /\s*Founded in 2023 and headquartered in Hyderabad, Intellisoft is a technology company working with businesses across India, including here in [^.]+\./g,
    "",
  ],
  [
    /Intellisoft is a technology company, founded in July 2023 and headquartered in Hyderabad, that helps/g,
    "Intellisoft is a technology company that helps",
  ],
  [
    /Intellisoft, a technology company founded in 2023 and headquartered in Hyderabad, works/g,
    "Intellisoft works",
  ],
  [
    /Intellisoft has worked with newly registered and growing businesses across India since it was founded in July 2023, and/g,
    "Intellisoft works with newly registered and growing businesses across India, and",
  ],
  [
    /Intellisoft started in 2023 with a focus on new and growing businesses, so we understand/g,
    "Intellisoft focuses on new and growing businesses, so we understand",
  ],
  [
    /Intellisoft is a technology company, founded in 2023, that works/g,
    "Intellisoft is a technology company that works",
  ],
  [
    /Hyderabad is where Intellisoft started in July 2023, and it is home to our head office\./g,
    "Hyderabad is home to our head office.",
  ],
  [
    /Intellisoft started in Hyderabad in 2023 and its head office is still here/g,
    "Intellisoft's head office is in Hyderabad",
  ],
  [
    /Intellisoft was founded in Hyderabad in July 2023 and has its head office here\./g,
    "Intellisoft has its head office in Hyderabad.",
  ],
  [
    /Because Intellisoft is headquartered in Hyderabad and works/g,
    "Because Intellisoft is based in Hyderabad and works",
  ],
  [
    /Intellisoft is a Hyderabad-headquartered technology company/g,
    "Intellisoft is a technology company based in Hyderabad",
  ],
  [/headquartered in Hyderabad/gi, "based in Hyderabad"],
  [/Hyderabad-headquartered/gi, "Hyderabad-based"],
];

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (entry.name.endsWith(".md")) files.push(full);
  }
  return files;
}

function cleanText(text) {
  let next = text;
  for (const [pattern, replacement] of replacements) {
    next = next.replace(pattern, replacement);
  }
  next = next.replace(/[ \t]+\./g, ".");
  next = next.replace(/\n{3,}/g, "\n\n");
  return next;
}

function splitBody(raw) {
  const match = raw.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n/);
  if (!match) return { head: "", body: raw };
  return { head: match[0], body: raw.slice(match[0].length) };
}

function paragraphs(body) {
  return body
    .trim()
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);
}

const files = walk(root);
const cityBodies = new Map();
for (const file of files) {
  if (path.basename(file) !== "index.md") continue;
  const raw = fs.readFileSync(file, "utf8");
  if (!/^page_type:\s*city\s*$/m.test(raw) && !/page_type:\s*city\b/.test(raw.split("---")[1] || "")) continue;
  const { body } = splitBody(raw);
  cityBodies.set(path.dirname(file), new Set(paragraphs(cleanText(body))));
}

let changed = 0;
let droppedCityParas = 0;
const leftovers = [];

for (const file of files) {
  const raw = fs.readFileSync(file, "utf8");
  let next = cleanText(raw);
  const { head, body } = splitBody(next);
  const cityParas = cityBodies.get(path.dirname(file));
  if (cityParas && path.basename(file) !== "index.md") {
    const parts = paragraphs(body);
    if (parts.length > 1 && cityParas.has(parts[1]) && !parts[1].startsWith("#")) {
      parts.splice(1, 1);
      droppedCityParas += 1;
      next = `${head}${parts.join("\n\n")}\n`;
    }
  }
  if (next !== raw) {
    changed += 1;
    if (apply) fs.writeFileSync(file, next, "utf8");
  }
  const scan = apply ? next : next;
  if (/founded|founding|headquartered in Hyderabad|including here in|started in (Hyderabad in )?(July )?2023|July 2023|\b2023\b/i.test(scan)) {
    const hits = scan
      .split(/\r?\n/)
      .filter((line) => /founded|founding|headquartered in Hyderabad|including here in|started in (Hyderabad in )?(July )?2023|July 2023|\b2023\b/i.test(line))
      .slice(0, 3);
    leftovers.push({ file: path.relative(root, file), hits });
  }
}

console.log(`${apply ? "Updated" : "Would update"} ${changed} files. Dropped repeated city paragraphs: ${droppedCityParas}. Leftover files: ${leftovers.length}`);
for (const item of leftovers.slice(0, 40)) {
  console.log(`\n${item.file}`);
  for (const hit of item.hits) console.log(`  ${hit.slice(0, 220)}`);
}
