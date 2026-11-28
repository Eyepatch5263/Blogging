export type StoryTableData = { headers?: string[]; rows: string[][] };

type ContentBlock = Record<string, unknown>;

function getData(block: ContentBlock): Record<string, unknown> {
  return block.data && typeof block.data === "object" ? block.data as Record<string, unknown> : {};
}

function cellHtml(value: unknown): string {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return "";
  const cell = value as Record<string, unknown>;
  if (typeof cell.text === "string") return cell.text;
  if (typeof cell.content === "string") return cell.content;
  return "";
}

function rowsFrom(value: unknown): string[][] {
  if (!Array.isArray(value)) return [];
  return value.map((row) => {
    if (Array.isArray(row)) return row.map(cellHtml);
    if (row && typeof row === "object") {
      const cells = (row as Record<string, unknown>).cells;
      if (Array.isArray(cells)) return cells.map(cellHtml);
    }
    return [];
  }).filter((row) => row.length > 0);
}

/** Convert the common Editor.js Table tool data shape into safe-to-render cell strings. */
export function getStructuredTable(block: ContentBlock): StoryTableData | null {
  if (String(block.type ?? "").toLowerCase() !== "table") return null;
  const data = getData(block);
  const rows = rowsFrom(data.content ?? data.rows ?? data.table);
  if (!rows.length) return null;
  const width = Math.max(...rows.map((row) => row.length));
  const normalizedRows = rows.map((row) => [...row, ...Array(Math.max(0, width - row.length)).fill("")]);
  const hasHeader = data.withHeadings === true || data.hasHeaderRow === true || data.headerRow === true;
  return hasHeader
    ? { headers: normalizedRows[0], rows: normalizedRows.slice(1) }
    : { rows: normalizedRows };
}

function plainText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;|&#160;|&#xA0;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;|&#34;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function paragraphText(block: ContentBlock): string {
  const data = getData(block);
  return typeof data.text === "string" ? data.text : "";
}

function pipeCells(block: ContentBlock): string[] | null {
  if (!["paragraph", "text"].includes(String(block.type ?? "").toLowerCase())) return null;
  const text = paragraphText(block).trim();
  if (!text.includes("|")) return null;
  const cells = text.replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/).map((cell) => cell.trim().replace(/\\\|/g, "|"));
  return cells.length >= 2 && cells.every((cell) => cell.length > 0) ? cells : null;
}

function isSeparatorRow(cells: string[]): boolean {
  return cells.every((cell) => /^:?-{3,}:?$/.test(plainText(cell).replace(/\s/g, "")));
}

function headerLabel(cell: string): string {
  return plainText(cell).replace(/:$/, "").trim();
}

function stripRepeatedHeader(cell: string, header: string): string {
  const escapedHeader = header.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const spacing = "(?:\\s|&nbsp;|&#160;)*";
  const label = `(?:<strong>|<b>)?${escapedHeader}:(?:<\\/strong>|<\\/b>)?`;
  return cell.replace(new RegExp(`^${spacing}${label}${spacing}`, "i"), "");
}

function isRepeatedHeaderRow(cells: string[], headers: string[]): boolean {
  return cells.length === headers.length && cells.every((cell, index) => {
    const text = plainText(cell).toLocaleLowerCase();
    return text.startsWith(`${headerLabel(headers[index]).toLocaleLowerCase()}:`);
  });
}

/** Identify a legacy table represented as a bold header paragraph and following pipe-delimited row paragraphs. */
export function getLegacyPipeTable(blocks: ContentBlock[], start: number): { table: StoryTableData; end: number } | null {
  const first = blocks[start];
  if (!first) return null;
  const firstCells = pipeCells(first);
  if (!firstCells || firstCells.length > 8) return null;

  const headers = firstCells.map(headerLabel);
  const nextCells = pipeCells(blocks[start + 1] ?? {});
  if (!nextCells || nextCells.length !== headers.length) return null;

  const separatorFollows = isSeparatorRow(nextCells);
  const looksLikeHeader = firstCells.every((cell) => /<(?:strong|b)>/i.test(cell))
    || headers.every((cell) => cell.length > 0 && cell.length < 60 && !/[.!?]$/.test(cell));
  if (!separatorFollows && (!looksLikeHeader || !isRepeatedHeaderRow(nextCells, headers))) return null;

  const dataRows: string[][] = [];
  let end = start + 1;
  if (separatorFollows) end += 1;

  while (end < blocks.length) {
    const cells = pipeCells(blocks[end]);
    if (!cells || cells.length !== headers.length || isSeparatorRow(cells)) break;
    if (!separatorFollows && !isRepeatedHeaderRow(cells, headers)) break;
    dataRows.push(cells.map((cell, index) => stripRepeatedHeader(cell, headers[index])));
    end += 1;
  }

  if (!dataRows.length) return null;
  return { table: { headers, rows: dataRows }, end };
}
