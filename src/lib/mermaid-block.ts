const MERMAID_START = /^\s*(?:%%[^\r\n]*(?:\r?\n|$)\s*)*(?:graph|flowchart|sequenceDiagram|classDiagram|stateDiagram(?:-v2)?|erDiagram|journey|gantt|pie|mindmap|timeline|gitGraph|quadrantChart|sankey(?:-beta)?|xychart(?:-beta)?|block(?:-beta)?|architecture(?:-beta)?|zenuml|requirementDiagram|C4(?:Context|Container|Component|Dynamic|Deployment)|packet(?:-beta)?)\b/i;
const CODE_FENCE = /^\s*(`{3,}|~{3,})\s*([^\r\n]*)\r?\n([\s\S]*?)\r?\n\1\s*$/;

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord {
  return value && typeof value === "object" && !Array.isArray(value) ? value as UnknownRecord : {};
}

function languageName(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.trim().toLowerCase().replace(/^language[-_:]/, "").split(/[\s,;{]/, 1)[0].replace(/[^a-z0-9+_.-]/g, "");
}

export function normalizeLegacyMermaidSource(source: string): string {
  return source.replace(/\[\(\(\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')\s*\)\)\]/g, "[($1)]");
}

export type MermaidBlockContent = { code: string; source: string; isMermaid: boolean };

export function extractMermaidBlock(blockValue: unknown): MermaidBlockContent {
  const block = asRecord(blockValue);
  const data = asRecord(block.data);
  const code = typeof data.code === "string"
    ? data.code
    : typeof data.source === "string"
      ? data.source
      : typeof data.text === "string"
        ? data.text.replace(/<br\s*\/?\s*>/gi, "\n").replace(/<[^>]*>/g, "")
        : "";

  const fence = code.match(CODE_FENCE);
  let source = fence ? fence[3] : code;
  const fenceLanguage = fence ? languageName(fence[2].trim().split(/\s+/, 1)[0]) : "";
  const header = source.match(/^\s*(?:language\s*:\s*)?mermaid\s*\r?\n([\s\S]*)$/i);
  if (header) source = header[1];

  const languageValues = [
    data.language,
    data.lang,
    data.codeLanguage,
    data.code_language,
    block.language,
    block.lang,
  ].filter((value) => typeof value === "string" && value.trim());
  const explicitLanguages = languageValues.map(languageName);
  const hasMermaidLanguage = explicitLanguages.includes("mermaid") || fenceLanguage === "mermaid" || Boolean(header);
  const hasOtherExplicitLanguage = explicitLanguages.length > 0 && !explicitLanguages.includes("mermaid") || Boolean(fence && fenceLanguage && fenceLanguage !== "mermaid");
  const declaredMermaidBlock = String(block.type ?? "").toLowerCase() === "mermaid" || data.mermaid === true;
  const inferFromSyntax = explicitLanguages.length === 0 && !(fence && fenceLanguage) && MERMAID_START.test(source);

  return {
    code,
    source: source.trim(),
    isMermaid: Boolean(source.trim()) && (declaredMermaidBlock || hasMermaidLanguage || (!hasOtherExplicitLanguage && inferFromSyntax)),
  };
}
