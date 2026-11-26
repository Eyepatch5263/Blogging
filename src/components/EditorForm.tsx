"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { JSONContent } from "@tiptap/react";
import { ArrowLeft, Eye, Send } from "runeicons-react";
import RichEditor, { toEditorJS } from "@/components/RichEditor";
import type { Story } from "@/types/blog";

export default function EditorForm({ story }: { story?: Story }) {
  const router = useRouter();
  const [title, setTitle] = useState(story?.title ?? "");
  const [des, setDes] = useState(story?.des ?? "");
  const [banner, setBanner] = useState(story?.banner ?? "");
  const [tagText, setTagText] = useState(story?.tags?.join(", ") ?? "");
  const [content, setContent] = useState<JSONContent | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const save = async (draft: boolean) => {
    setSaving(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/v1/create-blog", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, des, banner, content: toEditorJS(content), tags: tagText.split(",").map((tag) => tag.trim()).filter(Boolean), draft, ...(story?.blog_id ? { id: story.blog_id } : {}) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save this story");
      setMessage(draft ? "Draft saved." : "Your story is published.");
      if (!draft) router.push(`/blog/${encodeURIComponent(data.id)}`);
      else if (!story) router.replace(`/write/${encodeURIComponent(data.id)}`);
      router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save this story."); }
    finally { setSaving(false); }
  };
  return <main className="shell max-w-[900px] pb-28 pt-6 sm:pb-20 sm:pt-8">
    <Link href="/dashboard" className="inline-flex min-h-10 items-center gap-2 text-[12px] text-[var(--muted)] hover:text-[var(--moss)]"><ArrowLeft size={15}/> Your stories</Link>
    <div className="mb-7 mt-6 border-b border-[var(--line)] pb-6 sm:mt-8"><div className="eyebrow">The writing room</div><h1 className="serif mt-2 text-[clamp(36px,6vw,54px)] leading-tight">{story ? "Shape your story." : "Start with a thought."}</h1><p className="mt-2 max-w-[560px] text-[13px] leading-6 text-[var(--muted)]">Write and format your story, then save a draft or publish when you’re ready.</p></div>
    <div className="grid gap-5">
      <label className="grid gap-2 text-xs font-semibold text-[var(--ink-soft)]">Story title<input className="field serif !text-[21px] sm:!text-[23px]" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={180} placeholder="Give your story a title"/></label>
      <label className="grid gap-2 text-xs font-semibold text-[var(--ink-soft)]">A short introduction<textarea className="field min-h-[86px] resize-y" value={des} onChange={(event) => setDes(event.target.value)} maxLength={200} placeholder="What will readers find here?"/><span className="text-right text-[10px] font-normal text-[var(--muted)]">{des.length}/200</span></label>
      <label className="grid gap-2 text-xs font-semibold text-[var(--ink-soft)]">Cover image URL<input className="field" value={banner} onChange={(event) => setBanner(event.target.value)} type="url" placeholder="https://…"/></label>
      <label className="grid gap-2 text-xs font-semibold text-[var(--ink-soft)]">Topics <span className="font-normal text-[var(--muted)]">Separate with commas, up to 10.</span><input className="field" value={tagText} onChange={(event) => setTagText(event.target.value)} placeholder="culture, design, notes"/></label>
      <div><div className="mb-2 text-xs font-semibold text-[var(--ink-soft)]">Your story</div><RichEditor initialBlocks={(story?.content?.blocks ?? []) as Array<Record<string, unknown>>} onChange={setContent}/></div>
    </div>
    {error && <p role="alert" className="mt-4 text-sm text-[var(--danger)]">{error}</p>}{message && <p role="status" className="mt-4 text-sm text-[var(--moss)]">{message}</p>}
    <div className="sticky bottom-3 z-20 mt-7 grid gap-3 rounded-[12px] border border-[var(--line)] bg-[var(--surface)]/95 px-3 py-3 shadow-[0_12px_36px_-24px_rgba(0,0,0,.35)] backdrop-blur-lg sm:bottom-4 sm:flex sm:items-center sm:justify-between sm:gap-4 sm:rounded-full sm:px-4">
      <span className="hidden text-[11px] text-[var(--muted)] sm:block">{saving ? "Saving your work…" : "Your changes are saved when you choose."}</span>
      <div className="grid grid-cols-2 gap-2 sm:flex"><button type="button" onClick={() => void save(true)} disabled={saving} className="btn-outline !min-h-[40px] !px-3"><Eye size={14}/> Save draft</button><button type="button" onClick={() => void save(false)} disabled={saving} className="btn-primary !min-h-[40px] !px-3"><Send size={14}/> Publish</button></div>
    </div>
  </main>;
}
