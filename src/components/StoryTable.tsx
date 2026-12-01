import type { StoryTableData } from "@/lib/story-table";

export default function StoryTable({ headers, rows }: StoryTableData) {
  if (!rows.length && !headers?.length) return null;

  return (
    <div className="story-table my-8 min-w-0 max-w-full overflow-x-auto overscroll-x-contain rounded-lg border border-[var(--line)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]" role="region" aria-label="Scrollable story table" tabIndex={0}>
      <table className="w-full min-w-[520px] border-collapse text-left text-[14px] leading-6 text-[var(--ink-soft)] sm:text-[15px]">
        {headers?.length ? (
          <thead className="bg-[var(--surface-muted)] text-[var(--ink)]">
            <tr>{headers.map((cell, index) => <th key={index} scope="col" className="border-b border-[var(--line)] px-4 py-3 font-semibold" dangerouslySetInnerHTML={{ __html: cell }}/>)}</tr>
          </thead>
        ) : null}
        <tbody className="divide-y divide-[var(--line)]">
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="align-top even:bg-[var(--surface-muted)]/45">
              {row.map((cell, cellIndex) => <td key={cellIndex} className="border-r border-[var(--line)] px-4 py-3 last:border-r-0" dangerouslySetInnerHTML={{ __html: cell }}/>) }
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
