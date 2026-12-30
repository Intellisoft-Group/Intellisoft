import fs from "node:fs";
import path from "node:path";

export function readHtmlFragment(name: string): string {
  const filePath = path.join(process.cwd(), "src", "content", "html-fragments", `${name}.html`);
  if (!fs.existsSync(filePath)) return "";
  return fs.readFileSync(filePath, "utf8");
}
