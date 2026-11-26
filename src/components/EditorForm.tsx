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
  return <main className="shell max-w-[900px] pb-20 pt-8">
    <Link href="/dashboard" className="inline-flex items-center gap-2 text-[12px] text-[#7b837a]"><ArrowLeft size={15}/> Your stories</Link>
    <div className="mb-7 mt-8 border-b border-[var(--line)] pb-6"><div className="eyebrow">The writing room</div><h1 className="serif mt-2 text-[clamp(36px,6vw,54px)]">{story ? "Shape your story." : "Start with a thought."}</h1><p className="mt-2 text-[13px] text-[#7a827a]">Write and format your story, then save a draft or publish when you’re ready.</p></div>
    <div className="grid gap-5">
      <label className="grid gap-2 text-xs font-semibold text-[#566258]">Story title<input className="field serif !text-[22px]" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={180} placeholder="Give your story a title"/></label>
      <label className="grid gap-2 text-xs font-semibold text-[#566258]">A short introduction<textarea className="field min-h-[86px] resize-y" value={des} onChange={(event) => setDes(event.target.value)} maxLength={200} placeholder="What will readers find here?"/><span className="text-right text-[10px] font-normal text-[#8b9289]">{des.length}/200</span></label>
      <label className="grid gap-2 text-xs font-semibold text-[#566258]">Cover image URL<input className="field" value={banner} onChange={(event) => setBanner(event.target.value)} type="url" placeholder="https://…"/></label>
      <label className="grid gap-2 text-xs font-semibold text-[#566258]">Topics <span className="font-normal text-[#7b837a]">Separate with commas, up to 10.</span><input className="field" value={tagText} onChange={(event) => setTagText(event.target.value)} placeholder="culture, design, notes"/></label>
      <div><div className="mb-2 text-xs font-semibold text-[#566258]">Your story</div><RichEditor initialBlocks={(story?.content?.blocks ?? []) as Array<Record<string, unknown>>} onChange={setContent}/></div>
    </div>
    {error && <p role="alert" className="mt-4 text-sm text-[#a34534]">{error}</p>}{message && <p role="status" className="mt-4 text-sm text-[var(--moss)]">{message}</p>}
    <div className="sticky bottom-4 mt-7 flex flex-wrap items-center justify-between gap-3 rounded-full border border-[#e0e2db] bg-[#fbfaf6]/95 px-4 py-3 shadow-sm backdrop-blur"><span className="text-[11px] text-[#7c847b]">{saving ? "Saving your work…" : "Your changes are saved when you choose."}</span><div className="flex gap-2"><button onClick={() => save(true)} disabled={saving} className="btn-outline !min-h-[38px]"><Eye size={14}/> Save draft</button><button onClick={() => save(false)} disabled={saving} className="btn-primary !min-h-[38px]"><Send size={14}/> Publish</button></div></div>
  </main>;
}
