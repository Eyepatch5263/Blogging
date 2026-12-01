"use client";

import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { TableKit } from "@tiptap/extension-table";
import StarterKit from "@tiptap/starter-kit";
import { EditorContent, useEditor, useEditorState, type JSONContent } from "@tiptap/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { codeLanguageOptions, normalizeCodeLanguage } from "@/lib/code-highlighting";
import { extractMermaidBlock } from "@/lib/mermaid-block";
import { getLegacyPipeTable, getStructuredTable } from "@/lib/story-table";

function esc(value: string) { return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!); }
function safeHref(value: string) { try { const url = new URL(value); return ["https:", "http:", "mailto:"].includes(url.protocol) ? url.toString() : ""; } catch { return ""; } }
function legacyBlocksToHTML(blocks: Array<Record<string, unknown>> = []) {
  const html: string[] = [];
  for (let index = 0; index < blocks.length; index += 1) {
    const previousTable = index > 0 ? getLegacyPipeTable(blocks, index - 1) : null;
    if (previousTable && previousTable.end > index) continue;
    const legacyTable = getLegacyPipeTable(blocks, index);
    if (legacyTable) {
      const headers = legacyTable.table.headers?.length ? `<thead><tr>${legacyTable.table.headers.map((cell) => `<th><p>${cell}</p></th>`).join("")}</tr></thead>` : "";
      const rows = legacyTable.table.rows.map((row) => `<tr>${row.map((cell) => `<td><p>${cell}</p></td>`).join("")}</tr>`).join("");
      html.push(`<table>${headers}<tbody>${rows}</tbody></table>`);
      index = legacyTable.end - 1;
      continue;
    }
    const block = blocks[index];
    const data = (block.data ?? {}) as Record<string, unknown>;
    const text = typeof data.text === "string" ? data.text : "";
    html.push((() => {
      if (block.type === "header") { const level = Math.min(3, Math.max(1, Number(data.level) || 2)); return `<h${level}>${text}</h${level}>`; }
      if (block.type === "quote") return `<blockquote><p>${text}</p></blockquote>`;
      if (block.type === "list") { const items = Array.isArray(data.items) ? data.items as Array<string | { content?: string }> : []; const tag = data.style === "ordered" ? "ol" : "ul"; return `<${tag}>${items.map((item) => `<li><p>${typeof item === "string" ? item : item.content ?? ""}</p></li>`).join("")}</${tag}>`; }
      if (block.type === "image") { const file = data.file as { url?: string } | undefined; const src = safeHref(file?.url ?? ""); return src ? `<img src="${esc(src)}" alt="${esc(String(data.caption ?? ""))}">` : ""; }
      if (block.type === "code") { const storedLanguage = typeof data.language === "string" ? data.language : typeof data.lang === "string" ? data.lang : ""; const language = normalizeCodeLanguage(storedLanguage || (extractMermaidBlock(block).isMermaid ? "mermaid" : "")); const languageClass = language ? ` class="language-${esc(language)}"` : ""; const languageAttribute = language ? ` data-language="${esc(language)}"` : ""; return `<pre${languageAttribute}><code${languageClass}>${esc(String(data.code ?? text))}</code></pre>`; }
      if (block.type === "table") { const table = getStructuredTable(block); if (!table) return ""; const head = table.headers?.length ? `<thead><tr>${table.headers.map((cell) => `<th><p>${cell}</p></th>`).join("")}</tr></thead>` : ""; return `<table>${head}<tbody>${table.rows.map((row) => `<tr>${row.map((cell) => `<td><p>${cell}</p></td>`).join("")}</tr>`).join("")}</tbody></table>`; }
      if (block.type === "delimiter") return "<hr>";
      return text ? `<p>${text}</p>` : "";
    })());
  }
  return html.join("") || "<p></p>";
}
function textOf(node: JSONContent): string { if (node.type === "text") return node.text ?? ""; return (node.content ?? []).map(textOf).join(""); }
function inlineHTML(node: JSONContent): string {
  if (node.type === "hardBreak") return "<br>";
  let html = node.type === "text" ? esc(node.text ?? "") : (node.content ?? []).map(inlineHTML).join("");
  for (const mark of node.marks ?? []) {
    if (mark.type === "bold") html = `<strong>${html}</strong>`;
    else if (mark.type === "italic") html = `<em>${html}</em>`;
    else if (mark.type === "strike") html = `<s>${html}</s>`;
    else if (mark.type === "underline") html = `<u>${html}</u>`;
    else if (mark.type === "code") html = `<code>${html}</code>`;
    else if (mark.type === "link") { const href = safeHref(String(mark.attrs?.href ?? "")); if (href) html = `<a href="${esc(href)}">${html}</a>`; }
  }
  return html;
}
function blockHTML(node: JSONContent): string {
  if (node.type === "paragraph") return (node.content ?? []).map(inlineHTML).join("");
  return (node.content ?? []).map((child) => child.type === "paragraph" ? (child.content ?? []).map(inlineHTML).join("") : blockHTML(child)).join("");
}
export function toEditorJS(document: JSONContent | null) {
  const blocks = (document?.content ?? []).map((node, index) => {
    const id = `block-${index + 1}`;
    if (node.type === "paragraph") return { id, type: "paragraph", data: { text: blockHTML(node) } };
    if (node.type === "heading") return { id, type: "header", data: { text: blockHTML(node), level: Math.min(3, Math.max(1, Number(node.attrs?.level) || 2)) } };
    if (node.type === "blockquote") return { id, type: "quote", data: { text: blockHTML(node), caption: "", alignment: "left" } };
    if (node.type === "bulletList" || node.type === "orderedList") return { id, type: "list", data: { style: node.type === "orderedList" ? "ordered" : "unordered", items: (node.content ?? []).map((item) => blockHTML(item)) } };
    if (node.type === "table") { const tableRows = node.content ?? []; const withHeadings = tableRows[0]?.content?.some((cell) => cell.type === "tableHeader") ?? false; return { id, type: "table", data: { withHeadings, content: tableRows.map((row) => (row.content ?? []).map((cell) => blockHTML(cell))) } }; }
    if (node.type === "image") { const src = safeHref(String(node.attrs?.src ?? "")); return src ? { id, type: "image", data: { file: { url: src }, caption: String(node.attrs?.alt ?? ""), withBorder: false, withBackground: false, stretched: false } } : null; }
    if (node.type === "codeBlock") { const language = typeof node.attrs?.language === "string" ? node.attrs.language.trim() : ""; return { id, type: "code", data: { code: textOf(node), ...(language ? { language } : {}) } }; }
    if (node.type === "horizontalRule") return { id, type: "delimiter", data: {} };
    return { id, type: "paragraph", data: { text: esc(textOf(node)) } };
  }).filter(Boolean);
  return { time: Date.now(), version: "2.30.0", blocks };
}

export default function RichEditor({ initialBlocks, onChange, onDirtyChange, readOnly = false }: { initialBlocks: Array<Record<string, unknown>>; onChange: (content: JSONContent) => void; onDirtyChange?: () => void; readOnly?: boolean }) {
  const [error, setError] = useState("");
  const [urlDialog, setUrlDialog] = useState<"link" | "image" | null>(null);
  const [urlValue, setUrlValue] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);
  const selectionRef = useRef<{ from: number; to: number } | null>(null);
  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: { openOnClick: false, HTMLAttributes: { rel: "noopener noreferrer nofollow", target: "_blank" } } }), Image.configure({ allowBase64: false, HTMLAttributes: { class: "rich-image" } }), TableKit.configure({ table: { resizable: true } }), Placeholder.configure({ placeholder: "Let the first paragraph be enough…" })],
    content: legacyBlocksToHTML(initialBlocks),
    editable: !readOnly,
    immediatelyRender: false,
    onCreate: ({ editor: instance }) => onChange(instance.getJSON()),
    onUpdate: ({ editor: instance }) => { onChange(instance.getJSON()); onDirtyChange?.(); },
  });
  const toolbarState = useEditorState({ editor, selector: ({ editor: instance }) => instance ? { bold: instance.isActive("bold"), italic: instance.isActive("italic"), underline: instance.isActive("underline"), strike: instance.isActive("strike"), heading1: instance.isActive("heading", { level: 1 }), heading2: instance.isActive("heading", { level: 2 }), paragraph: instance.isActive("paragraph"), bulletList: instance.isActive("bulletList"), orderedList: instance.isActive("orderedList"), blockquote: instance.isActive("blockquote"), codeBlock: instance.isActive("codeBlock"), table: instance.isActive("table"), link: instance.isActive("link"), language: instance.isActive("codeBlock") ? String(instance.getAttributes("codeBlock").language ?? "") : "" } : null });
  const activeCodeLanguage = toolbarState?.language ?? "";
  const chooseCodeLanguage = (language: string) => {
    if (!editor) return;
    const attributes = { language };
    if (editor.isActive("codeBlock")) editor.chain().focus().updateAttributes("codeBlock", attributes).run();
    else editor.chain().focus().toggleCodeBlock(attributes).run();
  };
  useEffect(() => { editor?.setEditable(!readOnly); }, [editor, readOnly]);
  useEffect(() => { if (urlDialog) urlInputRef.current?.focus(); }, [urlDialog]);
  const openUrlDialog = (mode: "link" | "image") => {
    if (!editor) return;
    selectionRef.current = { from: editor.state.selection.from, to: editor.state.selection.to };
    setUrlValue(mode === "link" ? String(editor.getAttributes("link").href ?? "") : "");
    setError("");
    setUrlDialog(mode);
  };
  const insertFromURL = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editor || !urlDialog) return;
    const url = safeHref(urlValue.trim());
    if (!url || (urlDialog === "image" && !url.startsWith("https://"))) {
      setError(urlDialog === "image" ? "Use a valid https image URL." : "Use a valid http, https or mailto link.");
      return;
    }
    const chain = editor.chain().focus();
    if (selectionRef.current) chain.setTextSelection(selectionRef.current);
    if (urlDialog === "image") chain.setImage({ src: url }).run();
    else chain.extendMarkRange("link").setLink({ href: url }).run();
    setUrlDialog(null);
    setUrlValue("");
    setError("");
  };
  const uploadImage = async (file?: File) => {
    if (!file || !editor || readOnly) return; setError("");
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 10 * 1024 * 1024) { setError("Choose a JPEG, PNG or WebP image under 10 MB."); return; }
    const form = new FormData(); form.set("image", file);
    try { const response = await fetch("/api/v1/editor", { method: "POST", body: form }); const result = await response.json(); if (!response.ok || !result.file?.url) throw new Error(result.error || "Image upload is not available yet."); editor.chain().focus().setImage({ src: result.file.url, alt: file.name }).run(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Image upload failed."); }
  };
  const button = (label: string, title: string, action: () => void, active?: boolean) => <button type="button" key={label} title={title} aria-label={title} aria-pressed={active} onClick={action} disabled={!editor || readOnly} className={`min-h-11 min-w-11 shrink-0 rounded px-2 text-xs font-semibold transition-colors hover:bg-[var(--terracotta-soft)] disabled:opacity-40 sm:min-h-10 sm:min-w-10 ${active ? "bg-[var(--terracotta-soft)] text-[var(--terracotta)]" : "text-[var(--ink-soft)]"}`}>{label}</button>;
  if (!editor) return <div className="writing-surface w-full min-w-0 max-w-full min-h-[380px] rounded-[10px] border border-[var(--border-strong)] bg-[var(--surface)]" aria-label="Story editor"/>;
  return <section className="writing-surface w-full min-w-0 max-w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--surface)]" aria-label="Story editor">
    <div role="toolbar" aria-label="Story formatting" className="sticky top-[72px] z-10 flex flex-wrap items-center gap-1.5 border-b border-[var(--line)] bg-[var(--surface)] p-2.5">
      {button("B", "Bold", () => editor.chain().focus().toggleBold().run(), toolbarState?.bold)}
      {button("I", "Italic", () => editor.chain().focus().toggleItalic().run(), toolbarState?.italic)}
      {button("U", "Underline", () => editor.chain().focus().toggleUnderline().run(), toolbarState?.underline)}
      {button("S", "Strikethrough", () => editor.chain().focus().toggleStrike().run(), toolbarState?.strike)}
      <span aria-hidden="true" className="mx-1 hidden h-5 w-px bg-[var(--border-strong)] sm:block"/>
      {button("H1", "Large heading", () => editor.chain().focus().toggleHeading({ level: 1 }).run(), toolbarState?.heading1)}
      {button("H2", "Section heading", () => editor.chain().focus().toggleHeading({ level: 2 }).run(), toolbarState?.heading2)}
      {button("¶", "Paragraph", () => editor.chain().focus().setParagraph().run(), toolbarState?.paragraph)}
      {button("• List", "Bulleted list", () => editor.chain().focus().toggleBulletList().run(), toolbarState?.bulletList)}
      {button("1. List", "Numbered list", () => editor.chain().focus().toggleOrderedList().run(), toolbarState?.orderedList)}
      {button("❝", "Quote", () => editor.chain().focus().toggleBlockquote().run(), toolbarState?.blockquote)}
      {button("</>", "Code block", () => editor.chain().focus().toggleCodeBlock().run(), toolbarState?.codeBlock)}
      {button("▦ Table", "Insert a table with a header row", () => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run())}
      {toolbarState?.table && <>
        {button("+ Row", "Add a row after this one", () => editor.chain().focus().addRowAfter().run())}
        {button("+ Column", "Add a column after this one", () => editor.chain().focus().addColumnAfter().run())}
        {button("− Row", "Delete this row", () => editor.chain().focus().deleteRow().run())}
        {button("− Column", "Delete this column", () => editor.chain().focus().deleteColumn().run())}
        {button("Delete table", "Delete this table", () => editor.chain().focus().deleteTable().run())}
      </>}
      <label className="flex min-h-10 items-center rounded-md border border-[var(--border-strong)] px-2 text-[11px] text-[var(--ink-soft)] sm:min-h-8">
        <span className="sr-only">Code block language</span>
        <select aria-label="Code block language" value={activeCodeLanguage} onChange={(event) => chooseCodeLanguage(event.target.value)} disabled={!editor || readOnly} className="max-w-32 bg-transparent outline-none disabled:opacity-50">
          {codeLanguageOptions.map((language) => <option key={language.value || "auto"} value={language.value}>{language.label}</option>)}
        </select>
      </label>
      {button("↗ Link", "Add or edit a link", () => openUrlDialog("link"), toolbarState?.link)}
      {button("Image", "Insert image from a URL", () => openUrlDialog("image"))}
      {button("Upload", "Upload an image", () => fileRef.current?.click())}
      {button("↶", "Undo", () => editor.chain().focus().undo().run())}
      {button("↷", "Redo", () => editor.chain().focus().redo().run())}
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => { void uploadImage(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }}/>
    </div>
    {urlDialog && <form onSubmit={insertFromURL} className="flex flex-wrap items-end gap-3 border-b border-[var(--line)] bg-[var(--surface-muted)] px-4 py-3" aria-label={urlDialog === "link" ? "Insert or edit a link" : "Insert image from URL"}>
      <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs font-medium text-[var(--ink-soft)]" htmlFor="editor-url-input">{urlDialog === "link" ? "Web address" : "Image URL (HTTPS)"}
        <input ref={urlInputRef} id="editor-url-input" type="text" inputMode="url" autoComplete="url" value={urlValue} onChange={(event) => setUrlValue(event.target.value)} placeholder={urlDialog === "link" ? "https://example.com or mailto:hello@example.com" : "https://example.com/image.jpg"} className="min-h-10 w-full rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]" required/>
      </label>
      <button type="button" onClick={() => { setUrlDialog(null); setError(""); }} className="min-h-10 rounded-md border border-[var(--border-strong)] px-3 text-xs font-semibold text-[var(--ink-soft)] hover:bg-[var(--surface)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]">Cancel</button>
      <button type="submit" className="min-h-10 rounded-md bg-[var(--terracotta-fill)] px-3 text-xs font-semibold text-[var(--button-foreground)] hover:bg-[var(--terracotta-fill-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]">{urlDialog === "link" ? "Insert link" : "Insert image"}</button>
    </form>}
    <EditorContent editor={editor} className="tiptap-content w-full min-w-0 max-w-full min-h-[340px] px-3 py-4 sm:px-8 sm:py-6"/>
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-[var(--line)] px-4 py-2 text-[10px] text-[var(--text-tertiary)]"><span className="min-w-0">A clear page for whatever you have to say.</span></div>
    {error && <p role="alert" className="border-t border-[var(--danger-border)] bg-[var(--danger-soft)] px-4 py-2 text-xs text-[var(--danger)]">{error}</p>}
  </section>;
}
