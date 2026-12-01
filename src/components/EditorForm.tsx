"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { JSONContent } from "@tiptap/react";
import { ArrowLeft, Clock, Eye, Send } from "runeicons-react";
import RichEditor, { toEditorJS } from "@/components/RichEditor";
import { estimateReadingMinutes } from "@/lib/reading-time";
import { storyTopics } from "@/lib/topics";
import type { Story } from "@/types/blog";

function editorText(node: JSONContent | null): string {
  if (!node) return "";
  if (node.type === "text") return node.text ?? "";
  return (node.content ?? []).map(editorText).join(" ");
}

export default function EditorForm({ story }: { story?: Story }) {
  const router = useRouter();
  const [title, setTitle] = useState(story?.title ?? "");
  const [des, setDes] = useState(story?.des ?? "");
  const [banner, setBanner] = useState(story?.banner ?? "");
  const [tagText, setTagText] = useState(story?.tags?.join(", ") ?? "");
  const [content, setContent] = useState<JSONContent | null>(null);
  const [storyId, setStoryId] = useState<string | null>(story?.blog_id ?? null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingLocked, setEditingLocked] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [coverUploading, setCoverUploading] = useState(false);
  const [coverError, setCoverError] = useState("");
  const revision = useRef(0);
  const failedRevision = useRef<number | null>(null);
  const savingRef = useRef(false);
  const coverFileRef = useRef<HTMLInputElement>(null);
  const titleInputRef = useRef<HTMLTextAreaElement>(null);
  const topicInputRef = useRef<HTMLInputElement>(null);
  const autosaveEnabled = !story || story.draft !== false;
  const words = editorText(content).trim().split(/\s+/u).filter(Boolean).length;
  const minutes = estimateReadingMinutes(words);
  const topics = tagText.split(",").map((tag) => tag.trim()).filter(Boolean);
  const topicError = topics.length > 10 ? "Choose no more than 10 topics." : topics.some((tag) => tag.length > 40) ? "Each topic must be 40 characters or fewer." : "";

  const markDirty = () => {
    revision.current += 1;
    setDirty(true);
    setError("");
    setMessage("");
  };

  const uploadCover = async (file?: File) => {
    setCoverError("");
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 10 * 1024 * 1024) {
      setCoverError("Choose a JPEG, PNG or WebP image under 10 MB.");
      return;
    }
    setCoverUploading(true);
    try {
      const signatureResponse = await fetch("/api/v1/cover-image-signature", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const signedUpload = await signatureResponse.json();
      if (!signatureResponse.ok || typeof signedUpload.cloudName !== "string" || typeof signedUpload.apiKey !== "string" || typeof signedUpload.signature !== "string" || typeof signedUpload.timestamp !== "number" || typeof signedUpload.folder !== "string" || typeof signedUpload.publicId !== "string" || typeof signedUpload.format !== "string") {
        throw new Error(signedUpload.error || "Could not prepare the cover image upload.");
      }
      const form = new FormData();
      form.set("file", file);
      form.set("api_key", signedUpload.apiKey);
      form.set("timestamp", String(signedUpload.timestamp));
      form.set("folder", signedUpload.folder);
      form.set("public_id", signedUpload.publicId);
      form.set("format", signedUpload.format);
      form.set("signature", signedUpload.signature);
      const uploadResponse = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(signedUpload.cloudName)}/image/upload`, { method: "POST", body: form });
      const result = await uploadResponse.json();
      if (!uploadResponse.ok || typeof result.secure_url !== "string" || !result.secure_url.startsWith("https://")) {
        throw new Error(result.error?.message || "Cloudinary could not upload the cover image.");
      }
      setBanner(result.secure_url);
      markDirty();
    } catch (cause) {
      setCoverError(cause instanceof Error ? cause.message : "Cover image upload failed.");
    } finally {
      setCoverUploading(false);
    }
  };

  const save = async (draft: boolean, automatic = false) => {
    if (savingRef.current) return;
    if (!title.trim()) {
      setError("Add a title before saving this story.");
      titleInputRef.current?.focus();
      return;
    }
    if (topicError) {
      setError(topicError);
      topicInputRef.current?.focus();
      return;
    }
    if (!draft) {
      const blocks = toEditorJS(content).blocks;
      const hasBody = Boolean(content?.content?.some((node) => node.type === "image" ? Boolean(node.attrs?.src) : editorText(node).trim()));
      if (!des.trim()) { setError("Add a short description before publishing."); document.getElementById("story-subtitle")?.focus(); return; }
      if (!blocks.length || !hasBody) { setError("Add some story content before publishing."); document.getElementById("story-editor")?.focus(); return; }
      if (!tagText.split(",").some((tag) => tag.trim())) { setError("Add at least one topic before publishing."); topicInputRef.current?.focus(); return; }
    }
    savingRef.current = true;
    const savedRevision = revision.current;
    setSaving(true);
    if (!automatic) setEditingLocked(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/v1/create-blog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          des,
          banner,
          content: toEditorJS(content),
          tags: topics,
          draft,
          ...(storyId ? { id: storyId } : {}),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save this story");
      if (typeof data.id === "string" && !storyId) {
        setStoryId(data.id);
        if (draft) router.replace(`/write/${encodeURIComponent(data.id)}`);
      }
      if (revision.current === savedRevision) {
        setDirty(false);
        failedRevision.current = null;
      } else {
        setDirty(true);
      }
      if (!draft) {
        router.push(`/blog/${encodeURIComponent(data.id)}`);
        return;
      }
      if (!automatic) {
        setMessage("Draft saved.");
        router.refresh();
      }
    } catch (cause) {
      if (automatic && revision.current !== savedRevision) {
        failedRevision.current = null;
        setError("");
      } else {
        if (automatic) failedRevision.current = savedRevision;
        setError(cause instanceof Error ? cause.message : "Could not save this story.");
      }
    } finally {
      savingRef.current = false;
      setSaving(false);
      if (!automatic) setEditingLocked(false);
    }
  };

  useEffect(() => {
    if (!autosaveEnabled || !dirty || saving || !title.trim() || error || failedRevision.current === revision.current) return;
    const timer = window.setTimeout(() => { void save(true, true); }, 1100);
    return () => window.clearTimeout(timer);
  }, [autosaveEnabled, dirty, saving, title, des, banner, tagText, content, error, storyId]);

  const saveStatus = coverUploading
    ? "Uploading cover image…"
    : saving
    ? "Saving…"
    : error
      ? "Not saved · your writing is still here"
      : message || (!autosaveEnabled
        ? dirty ? "Unpublished changes" : "Published · use Publish to update"
        : dirty ? "Unsaved changes" : storyId ? "Draft saved" : "Autosave begins with your title");

  return <main className="writing-studio shell w-full min-w-0 max-w-[800px] pb-16 pt-4 sm:pb-20 sm:pt-8">
    <h1 className="sr-only">Writing studio</h1>
    <header className="flex min-w-0 flex-col gap-3 border-b border-[var(--line)] pb-4 sm:flex-row sm:items-center sm:justify-between">
      <Link href="/dashboard" className="inline-flex min-h-10 w-fit items-center gap-2 text-[12px] text-[var(--muted)] transition-colors hover:text-[var(--terracotta)]"><ArrowLeft size={15}/> Your stories</Link>
      <div className="flex min-w-0 flex-col gap-2 sm:items-end">
        <span role="status" aria-live="polite" className="min-w-0 text-[11px] text-[var(--muted)]">{saveStatus}</span>
        <div className="grid min-w-0 grid-cols-2 gap-2 sm:flex">
          {story && !story.draft
            ? <Link href={`/blog/${encodeURIComponent(story.blog_id)}`} target="_blank" rel="noreferrer" className="btn-outline min-w-0 !min-h-[44px] !px-3"><Eye size={14}/> View story</Link>
            : <button type="button" onClick={() => void save(true)} disabled={saving || coverUploading} className="btn-outline min-w-0 !min-h-[44px] !px-3"><Eye size={14}/> Save draft</button>}
          <button type="button" onClick={() => void save(false)} disabled={saving || coverUploading} className="btn-primary min-w-0 !min-h-[44px] !px-3"><Send size={14}/> {story && !story.draft ? "Publish changes" : "Publish"}</button>
        </div>
      </div>
    </header>

    <section className="mb-7 mt-7 border-b border-[var(--line)] pb-6 sm:mb-8 sm:mt-9 sm:pb-8">
      <div className="eyebrow">The writing studio</div>
      <p className="serif mt-2 text-[20px] leading-7 text-[var(--ink-soft)] sm:text-[23px]">A little space for good words.</p>
      <p className="mt-2 max-w-[560px] text-[13px] leading-6 text-[var(--muted)]">Start with a thought. Shape it at your own pace; your draft saves as you write.</p>
    </section>

    {error && <p id={!title.trim() ? "story-title-error" : undefined} role="alert" className="mb-5 rounded-[10px] border border-[var(--danger-border)] bg-[var(--danger-soft)] px-4 py-3 text-[12px] text-[var(--danger)]">{error}</p>}
    <div className="grid min-w-0 gap-7 sm:gap-8">
      <div className="min-w-0">
        <label htmlFor="story-title" className="sr-only">Story title</label>
        <textarea ref={(element) => { titleInputRef.current = element; if (element) { element.style.height = "auto"; element.style.height = `${element.scrollHeight}px`; } }} id="story-title" rows={1} className="writing-title" value={title} onChange={(event) => { const normalized = event.currentTarget.value.replace(/[\r\n]+/g, " "); setTitle(normalized); event.currentTarget.style.height = "auto"; event.currentTarget.style.height = `${event.currentTarget.scrollHeight}px`; markDirty(); }} onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }} readOnly={editingLocked} maxLength={180} placeholder="Give your story a title…" aria-invalid={Boolean(error && !title.trim())} aria-describedby={error && !title.trim() ? "story-title-error" : undefined} onInput={(event) => { event.currentTarget.style.height = "auto"; event.currentTarget.style.height = `${event.currentTarget.scrollHeight}px`; }}/>
        <label htmlFor="story-subtitle" className="sr-only">A short introduction</label>
        <textarea id="story-subtitle" className="writing-subtitle mt-4 min-h-[58px]" value={des} onChange={(event) => { setDes(event.target.value); markDirty(); }} readOnly={editingLocked} maxLength={200} placeholder="Add a subtitle that gives readers a reason to stay…"/>
        <div className="mt-1 text-right text-[10px] text-[var(--text-tertiary)]">{des.length}/200</div>
      </div>

      <div className="grid min-w-0 gap-5 border-y border-[var(--line)] py-5 sm:grid-cols-2 sm:gap-6">
        <div className="grid min-w-0 content-start gap-2 text-[12px] font-semibold text-[var(--ink-soft)]">
          <span>Cover image</span>
          <span className="font-normal text-[var(--muted)]">Optional · upload from your device, or skip for a text-only story</span>
          <input ref={coverFileRef} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose a cover image file" className="sr-only" disabled={editingLocked || coverUploading} onChange={(event) => { void uploadCover(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }}/>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <button type="button" onClick={() => coverFileRef.current?.click()} disabled={editingLocked || coverUploading} className="btn-outline !min-h-[44px] !px-3">{coverUploading ? "Uploading…" : banner ? "Replace cover image" : "Upload cover image"}</button>
            {banner && <button type="button" onClick={() => { setBanner(""); setCoverError(""); markDirty(); }} disabled={editingLocked || coverUploading} className="min-h-[44px] rounded-[6px] px-3 text-[12px] font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] disabled:opacity-50">Remove</button>}
          </div>
          {coverUploading && <p role="status" className="text-[11px] text-[var(--muted)]">Uploading your cover image to Cloudinary…</p>}
          {coverError && <p role="alert" className="text-[11px] text-[var(--danger)]">{coverError}</p>}
          {banner && <figure className="mt-1 min-w-0 overflow-hidden rounded-[8px] border border-[var(--line)] bg-[var(--surface-muted)]"><img src={banner} alt="Cover image preview" className="aspect-[1.8] w-full object-cover"/><figcaption className="truncate px-3 py-2 text-[10px] font-normal text-[var(--muted)]">Uploaded cover image</figcaption></figure>}
        </div>
        <label className="grid min-w-0 content-start gap-2 text-[12px] font-semibold text-[var(--ink-soft)]">Topics <span className="font-normal text-[var(--muted)]">Add at least one to publish · separate with commas</span><input ref={topicInputRef} list="story-topic-options" className="field min-w-0" value={tagText} onChange={(event) => { setTagText(event.target.value); markDirty(); }} readOnly={editingLocked} placeholder="culture, ideas, notes" aria-invalid={Boolean(topicError)} aria-describedby={topicError ? "story-topics-error" : undefined}/><datalist id="story-topic-options">{storyTopics.map(({ label, tag }) => <option key={tag} value={tag}/>)}</datalist>{topicError && <span id="story-topics-error" role="alert" className="font-normal text-[var(--danger)]">{topicError}</span>}</label>
      </div>

      <section id="story-editor" tabIndex={-1} className="min-w-0 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--focus-ring)]" aria-label="Story body">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="serif text-[21px] text-[var(--ink)] sm:text-[23px]">Your story</h2>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--muted)]"><Clock size={13}/>{words} {words === 1 ? "word" : "words"} · {minutes} min read</span>
        </div>
        <RichEditor initialBlocks={(story?.content?.blocks ?? []) as Array<Record<string, unknown>>} onChange={setContent} onDirtyChange={markDirty} readOnly={editingLocked}/>
      </section>
    </div>
  </main>;
}
