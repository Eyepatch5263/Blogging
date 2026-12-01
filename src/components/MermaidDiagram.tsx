"use client";

import { useEffect, useId, useState } from "react";
import { normalizeLegacyMermaidSource } from "@/lib/mermaid-block";

type DiagramTheme = "neutral" | "dark";
type RenderState = { source: string; theme: DiagramTheme; kind: "loading" } | { source: string; theme: DiagramTheme; kind: "ready"; svg: string; compatibilityFixed?: boolean } | { source: string; theme: DiagramTheme; kind: "error"; message: string };
type SvgPurifier = { sanitize: (input: string, options?: Record<string, unknown>) => string };
type MermaidAssets = {
  mermaid: typeof import("mermaid").default;
  purifier: SvgPurifier;
};

let assetsPromise: Promise<MermaidAssets> | undefined;
let renderSequence = 0;

function loadMermaidAssets(): Promise<MermaidAssets> {
  if (!assetsPromise) {
    assetsPromise = Promise.all([import("mermaid"), import("dompurify")]).then(([mermaidModule, purifierModule]) => {
      const mermaid = mermaidModule.default;
      const purifierExport = purifierModule.default as unknown as ((window: Window) => SvgPurifier) & { sanitize?: SvgPurifier["sanitize"] };
      const purifier: SvgPurifier = typeof purifierExport === "function" && typeof purifierExport.sanitize !== "function"
        ? purifierExport(window)
        : purifierExport as unknown as SvgPurifier;
      if (typeof purifier.sanitize !== "function") throw new Error("SVG sanitizer could not be initialized");
      return { mermaid, purifier };
    }).catch((error: unknown) => {
      assetsPromise = undefined;
      throw error;
    });
  }
  return assetsPromise!;
}

export default function MermaidDiagram({ source, label = "Mermaid diagram" }: { source: string; label?: string }) {
  const reactId = useId();
  const diagramId = `inkwell-mermaid-${reactId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [theme, setTheme] = useState<DiagramTheme>("neutral");
  const [state, setState] = useState<RenderState>({ source, theme: "neutral", kind: "loading" });
  useEffect(() => {
    const syncTheme = () => setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "neutral");
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);
  const sourceTooLarge = source.length > 20_000;
  const invalidSource = !source.trim() || sourceTooLarge;
  const currentState: RenderState = invalidSource
    ? { source, theme, kind: "error", message: sourceTooLarge ? "Diagram source exceeds the 20,000-character rendering limit." : "Diagram source is empty." }
    : state.source === source && state.theme === theme
      ? state
      : { source, theme, kind: "loading" };
  const displaySource = sourceTooLarge ? `${source.slice(0, 20_000)}\n[Diagram source truncated at 20,000 characters]` : source;

  useEffect(() => {
    let active = true;
    if (invalidSource) return () => { active = false; };

    const renderId = `${diagramId}-${++renderSequence}`;
    void (async () => {
      try {
        const { mermaid, purifier } = await loadMermaidAssets();
        if (!active) return;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme,
          maxTextSize: 20_000,
          maxEdges: 300,
          htmlLabels: false,
          flowchart: { useMaxWidth: true },
        });
        let compatibilityFixed = false;
        let result: Awaited<ReturnType<typeof mermaid.render>>;
        try {
          result = await mermaid.render(renderId, source);
        } catch (error: unknown) {
          const compatibleSource = normalizeLegacyMermaidSource(source);
          if (compatibleSource === source) throw error;
          result = await mermaid.render(`${renderId}-compat`, compatibleSource);
          compatibilityFixed = true;
        }
        const svg = purifier.sanitize(result.svg, {
          USE_PROFILES: { svg: true, svgFilters: true },
          RETURN_TRUSTED_TYPE: false,
        });
        if (!active) return;
        if (!svg || !/<svg(?:\s|>)/i.test(svg)) throw new Error("Mermaid returned no SVG");
        setState({ source, theme, kind: "ready", svg, compatibilityFixed });
      } catch (error: unknown) {
        if (active) {
          const message = error instanceof Error ? error.message.split("\n", 1)[0].slice(0, 240) : "The renderer could not process this diagram.";
          setState({ source, theme, kind: "error", message });
        }
      }
    })();

    return () => { active = false; };
  }, [diagramId, invalidSource, source, theme]);

  return (
    <figure className="my-7 overflow-hidden rounded-md border border-[var(--line)] bg-[var(--surface)]">
      <figcaption className="border-b border-[var(--line)] px-4 py-2 text-[11px] font-semibold tracking-[0.08em] text-[var(--muted)]">{label}</figcaption>
      {currentState.kind === "loading" && (
        <div role="status" className="px-4 py-8 text-center text-sm text-[var(--muted)]">Rendering diagram…</div>
      )}
      {currentState.kind === "ready" && (
        <>
        {currentState.compatibilityFixed && <div role="status" className="border-b border-[var(--line)] bg-[var(--surface-muted)] px-4 py-2 text-xs text-[var(--text-secondary)]">Rendered with a compatibility correction for an older database-node label; the original source below is unchanged.</div>}
          <div
            role="img"
            aria-label={label}
            className="mermaid-diagram min-w-0 overflow-x-auto p-4 [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full"
            dangerouslySetInnerHTML={{ __html: currentState.svg }}
        />
        </>
      )}
      {currentState.kind === "error" && (
        <div role="status" className="border-b border-[var(--danger-border)] bg-[var(--danger-soft)] px-4 py-2 text-sm text-[var(--danger)]">
          This diagram could not be rendered, so its source is shown below. {currentState.message}
        </div>
      )}
      <details className="border-t border-[var(--line)] px-4 py-3 text-sm text-[var(--text-secondary)]" open={currentState.kind === "error"}>
        <summary className="cursor-pointer font-medium">View diagram source</summary>
        <pre className="mt-3 max-h-[480px] overflow-auto rounded bg-[var(--code-surface)] p-4 text-xs leading-6 text-[var(--ink-soft)]"><code>{displaySource}</code></pre>
      </details>
    </figure>
  );
}
