import sanitizeHtml from "sanitize-html";

const options: sanitizeHtml.IOptions = {
  allowedTags: ["a", "b", "strong", "i", "em", "u", "s", "del", "code", "br", "mark", "sub", "sup"],
  allowedAttributes: { a: ["href", "target", "rel"] },
  allowedSchemes: ["http", "https", "mailto"],
  allowProtocolRelative: false,
  transformTags: { a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer nofollow", target: "_blank" }, true) },
};
function sanitizeTableCell(cell: unknown): unknown {
  if (typeof cell === "string") return sanitizeHtml(cell, options);
  if (!cell || typeof cell !== "object" || Array.isArray(cell)) return cell;
  const value = { ...(cell as Record<string, unknown>) };
  if (typeof value.text === "string") value.text = sanitizeHtml(value.text, options);
  if (typeof value.content === "string") value.content = sanitizeHtml(value.content, options);
  return value;
}
function sanitizeTableData(data: Record<string, unknown>) {
  for (const key of ["content", "rows", "table"]) {
    const rows = data[key];
    if (!Array.isArray(rows)) continue;
    data[key] = rows.map((row) => {
      if (Array.isArray(row)) return row.map(sanitizeTableCell);
      if (row && typeof row === "object" && !Array.isArray(row)) {
        const entry = { ...(row as Record<string, unknown>) };
        if (Array.isArray(entry.cells)) entry.cells = entry.cells.map(sanitizeTableCell);
        return entry;
      }
      return row;
    });
  }
}
export function sanitizeStoryBlocks(blocks: unknown) {
  if (!Array.isArray(blocks)) return [];
  return blocks.map((entry) => {
    if (!entry || typeof entry !== "object") return entry;
    const block = entry as Record<string, unknown>;
    const data = block.data && typeof block.data === "object" ? { ...(block.data as Record<string, unknown>) } : {};
    if (typeof data.text === "string") data.text = sanitizeHtml(data.text, options);
    if (Array.isArray(data.items)) data.items = data.items.map((item) => typeof item === "string" ? sanitizeHtml(item, options) : item && typeof item === "object" && typeof (item as { content?: unknown }).content === "string" ? { ...(item as Record<string, unknown>), content: sanitizeHtml((item as { content: string }).content, options) } : item);
    if (String(block.type ?? "").toLowerCase() === "table") sanitizeTableData(data);
    return { ...block, data };
  });
}
export function sanitizeStoryContent(content: unknown): unknown {
  if (Array.isArray(content)) return content.map((document) => sanitizeStoryContent(document));
  if (!content || typeof content !== "object") return content;
  const document = content as Record<string, unknown>;
  return Array.isArray(document.blocks) ? { ...document, blocks: sanitizeStoryBlocks(document.blocks) } : document;
}
export function normalizeStoryContent(content: unknown): { blocks: Array<Record<string, unknown>> } {
  const documents = Array.isArray(content) ? content : [content];
  const document = documents.find((value) => value && typeof value === "object" && !Array.isArray(value) && Array.isArray((value as Record<string, unknown>).blocks)) as Record<string, unknown> | undefined;
  return { ...(document ?? {}), blocks: sanitizeStoryBlocks(document?.blocks) };
}
