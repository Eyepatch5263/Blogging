"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, FilePenLine, Plus, Trash2 } from "runeicons-react";
import type { Story } from "@/types/blog";

export default function DashboardPanel({ stories }: { stories: Story[] }) {
  const router = useRouter(); const [items, setItems] = useState(stories); const [error, setError] = useState("");
  const remove = async (id: string) => { if (!confirm("Delete this story? This can’t be undone.")) return; const response = await fetch("/api/v1/delete-blog", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ blog_id: id }) }); const data = await response.json(); if (!response.ok) { setError(data.error); return; } setItems((all) => all.filter((item) => item.blog_id !== id)); router.refresh(); };
  return <section>
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4"><div><div className="eyebrow">Your desk</div><h2 className="serif mt-1 text-[29px]">Your stories</h2></div><Link href="/write" className="btn-primary !min-h-[40px]"><Plus size={15}/> New story</Link></div>
    {error && <p role="alert" className="mb-3 text-sm text-[var(--danger)]">{error}</p>}
    {items.length ? <div className="divide-y divide-[var(--line)] border-y border-[var(--line)]">{items.map((story) => <article key={story.blog_id} className="grid gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-5">
      <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="tag !py-1">{story.draft ? "Draft" : "Published"}</span><span className="text-[11px] text-[var(--text-tertiary)]">{story.publishedAt ? new Date(story.publishedAt).toLocaleDateString() : "Not published"}</span></div><h3 className="serif mt-2 break-words text-[20px] leading-tight sm:text-[21px]">{story.title}</h3><p className="mt-1 text-xs text-[var(--muted)]">{story.activity?.total_reads ?? 0} reads · {story.activity?.total_likes ?? 0} likes</p></div>
      <div className="flex items-center gap-2 sm:justify-end"><Link href={`/write/${encodeURIComponent(story.blog_id)}`} aria-label={`Edit ${story.title}`} title="Edit story" className="btn-outline !min-h-[40px] !w-11 !px-0"><FilePenLine size={15}/></Link>{!story.draft && <Link href={`/blog/${encodeURIComponent(story.blog_id)}`} aria-label={`View ${story.title}`} title="View story" className="btn-outline !min-h-[40px] !w-11 !px-0"><ArrowUpRight size={15}/></Link>}<button onClick={() => remove(story.blog_id)} aria-label={`Delete ${story.title}`} title="Delete story" className="btn-outline !min-h-[40px] !w-11 !px-0 text-[var(--danger)]"><Trash2 size={15}/></button></div>
    </article>)}</div> : <div className="border-y border-[var(--line)] py-12 text-center"><h3 className="serif text-[25px]">A blank page, in the best way.</h3><p className="mt-2 text-[13px] text-[var(--muted)]">Your drafts and published stories will gather here.</p><Link href="/write" className="btn-primary mt-5"><Plus size={15}/> Write a story</Link></div>}
  </section>;
}
