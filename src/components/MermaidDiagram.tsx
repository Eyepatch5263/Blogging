"use client";

import { useEffect, useId, useState } from "react";

type RenderState = { source: string; kind: "loading" } | { source: string; kind: "ready"; svg: string } | { source: string; kind: "error" };
type MermaidAssets = {
  mermaid: typeof import("mermaid").default;
  purifier: typeof import("dompurify").default;
};

let assetsPromise: Promise<MermaidAssets> | undefined;
let renderSequence = 0;

function loadMermaidAssets(): Promise<MermaidAssets> {
  if (!assetsPromise) {
    assetsPromise = Promise.all([import("mermaid"), import("dompurify")]).then(([mermaidModule, purifierModule]) => {
      const mermaid = mermaidModule.default;
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: "strict",
        theme: "neutral",
        maxTextSize: 20_000,
        maxEdges: 300,
        flowchart: { htmlLabels: false, useMaxWidth: true },
      });
      return { mermaid, purifier: purifierModule.default };
    }).catch((error: unknown) => {
      assetsPromise = undefined;
      throw error;
    });
  }
  return assetsPromise;
}

export default function MermaidDiagram({ source }: { source: string }) {
  const reactId = useId();
  const diagramId = `inkwell-mermaid-${reactId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [state, setState] = useState<RenderState>({ source, kind: "loading" });
  const sourceTooLarge = source.length > 20_000;
  const invalidSource = !source.trim() || sourceTooLarge;
  const currentState: RenderState = invalidSource
    ? { source, kind: "error" }
    : state.source === source
      ? state
      : { source, kind: "loading" };
  const displaySource = sourceTooLarge ? `${source.slice(0, 20_000)}\n[Diagram source truncated at 20,000 characters]` : source;

  useEffect(() => {
    let active = true;
    if (invalidSource) return () => { active = false; };

    const renderId = `${diagramId}-${++renderSequence}`;
    void (async () => {
      try {
        const { mermaid, purifier } = await loadMermaidAssets();
        const result = await mermaid.render(renderId, source);
        const svg = purifier.sanitize(result.svg, {
          USE_PROFILES: { svg: true, svgFilters: true },
          RETURN_TRUSTED_TYPE: false,
        });
        if (!active) return;
        if (!svg || !/<svg(?:\s|>)/i.test(svg)) throw new Error("Mermaid returned no SVG");
        setState({ source, kind: "ready", svg });
      } catch {
        if (active) setState({ source, kind: "error" });
      }
    })();

    return () => { active = false; };
  }, [diagramId, invalidSource, source]);

  return (
    <figure className="my-7 overflow-hidden rounded-md border border-[#e1e5dd] bg-[#fbfcf9]">
      <div className="border-b border-[#e7eae4] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#788278]">
        Diagram
      </div>
      {currentState.kind === "loading" && (
        <div role="status" className="px-4 py-8 text-center text-sm text-[#747c74]">Rendering diagram…</div>
      )}
      {currentState.kind === "ready" && (
        <div
          role="img"
          aria-label="Mermaid diagram"
          className="min-w-0 overflow-x-auto p-4 [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full"
          dangerouslySetInnerHTML={{ __html: currentState.svg }}
        />
      )}
      {currentState.kind === "error" && (
        <div role="status" className="border-b border-[#f0d7d1] bg-[#fcf3f0] px-4 py-2 text-sm text-[#8f4537]">
          This diagram could not be rendered, so its source is shown below.
        </div>
      )}
      <details className="border-t border-[#e7eae4] px-4 py-3 text-sm text-[#657067]" open={currentState.kind === "error"}>
        <summary className="cursor-pointer font-medium">View diagram source</summary>
        <pre className="mt-3 max-h-[480px] overflow-auto rounded bg-[#eef0eb] p-4 text-xs leading-6 text-[#344037]"><code>{displaySource}</code></pre>
      </details>
    </figure>
  );
}
