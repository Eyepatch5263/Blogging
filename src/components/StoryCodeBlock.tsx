"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { codeHighlighter, codeLanguageOptions, normalizeCodeLanguage } from "@/lib/code-highlighting";

type TokenNode = {
  type?: unknown;
  value?: unknown;
  tagName?: unknown;
  properties?: { className?: unknown };
  children?: unknown;
};

function renderToken(node: unknown, key: string): ReactNode {
  if (!node || typeof node !== "object") return null;
  const token = node as TokenNode;
  if (token.type === "text" && typeof token.value === "string") return token.value;

  const children = Array.isArray(token.children)
    ? token.children.map((child, index) => renderToken(child, `${key}-${index}`))
    : null;
  if (token.type !== "element" || token.tagName !== "span") return children;

  const rawClasses = token.properties?.className;
  const className = (Array.isArray(rawClasses) ? rawClasses : typeof rawClasses === "string" ? rawClasses.split(/\s+/) : [])
    .filter((value): value is string => typeof value === "string" && /^[a-zA-Z0-9_-]+$/.test(value))
    .join(" ");
  return <span key={key} className={className || undefined}>{children}</span>;
}

export default function StoryCodeBlock({ code, language, label }: { code: string; language?: unknown; label?: string }) {
  const [copyFeedback, setCopyFeedback] = useState("");
  const normalizedLanguage = normalizeCodeLanguage(language);
  const languageLabel = codeLanguageOptions.find((option) => option.value === normalizedLanguage)?.label ?? normalizedLanguage;
  const blockLabel = label?.trim() || languageLabel || "Code block";
  let tokens: unknown[] = [{ type: "text", value: code }];
  if (code.length <= 100_000 && normalizedLanguage !== "plaintext" && normalizedLanguage !== "text" && normalizedLanguage !== "txt") {
    try {
      const tree = normalizedLanguage && codeHighlighter.registered(normalizedLanguage)
        ? codeHighlighter.highlight(normalizedLanguage, code)
        : codeHighlighter.highlightAuto(code);
      tokens = tree.children;
    } catch {
      tokens = [{ type: "text", value: code }];
    }
  }
  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopyFeedback("Copied");
    } catch {
      setCopyFeedback("Select code to copy");
    }
  };

  return (
    <figure className="story-code-block my-6 min-w-0 max-w-full overflow-hidden rounded-[8px] border border-[var(--line)] bg-[var(--code-surface)]">
      <figcaption className="flex min-h-12 items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-1 text-[11px] font-semibold tracking-[0.08em] text-[var(--muted)]"><span className="min-w-0 truncate">{blockLabel}</span><span className="flex shrink-0 items-center gap-2"><span role="status" aria-live="polite" className="text-[10px] font-normal tracking-normal">{copyFeedback}</span><button type="button" onClick={() => void copyCode()} className="min-h-10 min-w-11 rounded px-2 text-[11px] font-semibold tracking-normal text-[var(--ink-soft)] transition-colors hover:bg-[var(--surface)] hover:text-[var(--terracotta)]" aria-label="Copy code to clipboard">Copy</button></span></figcaption>
      <pre className="max-w-full overflow-x-auto p-4 text-[13px] leading-[1.7] text-[var(--ink-soft)]"><code className={normalizedLanguage ? `language-${normalizedLanguage}` : undefined}>{tokens.map((token, index) => renderToken(token, `token-${index}`))}</code></pre>
    </figure>
  );
}
