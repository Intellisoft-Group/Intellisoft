export function jsonLd(node: unknown): string {
  return JSON.stringify(node).replace(/</g, "\\u003c");
}
