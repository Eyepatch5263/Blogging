import { common, createLowlight } from "lowlight";

export const codeHighlighter = createLowlight(common);

const languageLabels: Record<string, string> = {
  arduino: "Arduino",
  bash: "Bash",
  c: "C",
  cpp: "C++",
  csharp: "C#",
  css: "CSS",
  diff: "Diff",
  go: "Go",
  graphql: "GraphQL",
  html: "HTML",
  ini: "INI",
  java: "Java",
  javascript: "JavaScript",
  json: "JSON",
  kotlin: "Kotlin",
  less: "Less",
  lua: "Lua",
  makefile: "Makefile",
  markdown: "Markdown",
  objectivec: "Objective-C",
  perl: "Perl",
  php: "PHP",
  "php-template": "PHP template",
  plaintext: "Plain text",
  python: "Python",
  "python-repl": "Python REPL",
  r: "R",
  ruby: "Ruby",
  rust: "Rust",
  scss: "SCSS",
  shell: "Shell",
  sql: "SQL",
  swift: "Swift",
  typescript: "TypeScript",
  vbnet: "VB.NET",
  wasm: "WebAssembly",
  xml: "XML",
  yaml: "YAML",
};

export const codeLanguageOptions = [
  { value: "", label: "Auto-detect" },
  { value: "mermaid", label: "Mermaid" },
  ...codeHighlighter.listLanguages().map((value) => ({
    value,
    label: languageLabels[value] ?? value[0].toUpperCase() + value.slice(1),
  })),
];

export function normalizeCodeLanguage(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.trim().toLowerCase().replace(/^language[-_:]/, "").split(/[\s,;{]/, 1)[0].replace(/[^a-z0-9+_.-]/g, "");
}
