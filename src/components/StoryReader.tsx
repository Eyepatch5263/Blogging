"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { ArrowLeft, Heart, MessageCircle, Pencil, Send, Trash2 } from "runeicons-react";
import StoryCodeBlock from "@/components/StoryCodeBlock";
import StoryCard from "@/components/StoryCard";
import MermaidDiagram from "@/components/MermaidDiagram";
import StoryTable from "@/components/StoryTable";
import { countStoryWords, estimateReadingMinutes } from "@/lib/reading-time";
import { extractMermaidBlock } from "@/lib/mermaid-block";
import { getLegacyPipeTable, getStructuredTable } from "@/lib/story-table";
import type { Story } from "@/types/blog";

type Person = { _id?: string; personal_info?: { name?: string; username?: string; profile_img?: string } };
type CommentItem = { _id: string; comment: string; commentedAt?: string; commented_by?: Person; children?: CommentItem[] };
function getBlockLabel(block: Record<string, unknown>, data: Record<string, unknown>): string | undefined {
  const candidates = [data.title, data.name, data.label, data.caption, block.title, block.name, block.label, block.caption];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) return candidate.trim().slice(0, 120);
  }
  return undefined;
}
function Block({ block, storyTitle, blockIndex }: { block: Record<string, unknown>; storyTitle: string; blockIndex: number }) {
  const data = (block.data ?? {}) as Record<string, unknown>;
  const text = typeof data.text === "string" ? data.text : "";
  const table = getStructuredTable(block);
  if (table) return <StoryTable {...table}/>;
  if (block.type === "header") { const level = Math.min(4, Math.max(2, Number(data.level) || 2)); const className = "serif my-8 scroll-mt-24 text-[clamp(25px,5vw,32px)] leading-tight"; const id = `story-section-${blockIndex}`; if (level === 2) return <h2 id={id} className={className} dangerouslySetInnerHTML={{ __html: text }}/>; if (level === 3) return <h3 id={id} className={className} dangerouslySetInnerHTML={{ __html: text }}/>; return <h4 id={id} className={className} dangerouslySetInnerHTML={{ __html: text }}/>; }
  if (block.type === "quote") return <blockquote className="serif my-8 border-l-2 border-[var(--terracotta)] pl-5 text-[22px] italic leading-relaxed text-[var(--quote)]" dangerouslySetInnerHTML={{ __html: text }}/>;
  if (block.type === "image") { const file = data.file as { url?: string } | undefined; const caption = String(data.caption ?? "").trim(); const alt = String(data.alt ?? caption ?? "").trim() || `Image accompanying: ${storyTitle}`; return file?.url?.startsWith("https://") ? <figure className="my-8"><img src={file.url} alt={alt} className="mx-auto max-h-[580px] max-w-full rounded-[10px] object-contain"/>{caption && <figcaption className="mt-2 text-center text-xs text-[var(--muted)]">{caption}</figcaption>}</figure> : null; }
  if (block.type === "list") { const items = Array.isArray(data.items) ? data.items as Array<string | { content?: string }> : []; const List = data.style === "ordered" ? "ol" : "ul"; return <List className={`my-6 space-y-2 pl-6 leading-8 ${data.style === "ordered" ? "list-decimal" : "list-disc"}`}>{items.map((item, index) => <li key={index} dangerouslySetInnerHTML={{ __html: typeof item === "string" ? item : item.content ?? "" }}/>)}</List>; }
  if (block.type === "code" || block.type === "mermaid") {
    const diagram = extractMermaidBlock(block);
    const label = getBlockLabel(block, data);
    if (diagram.isMermaid) return <MermaidDiagram source={diagram.source} label={label ?? "Mermaid diagram"}/>;
    return <StoryCodeBlock code={diagram.code || text.replace(/<[^>]*>/g, "")} language={data.language ?? data.lang ?? block.language ?? block.lang} label={label}/>;
  }
  if (block.type === "delimiter") return <hr className="mx-auto my-8 max-w-[130px] border-0 border-t border-[var(--border-strong)]"/>;
  return text ? <p className="story-body my-5 text-[18px] leading-[1.8] text-[var(--ink-soft)] sm:text-[19px]" dangerouslySetInnerHTML={{ __html: text }}/> : null;
}
function StoryBlocks({ blocks, storyTitle }: { blocks: Array<Record<string, unknown>>; storyTitle: string }) {
  const rendered: React.ReactNode[] = [];
  let index = 0;
  while (index < blocks.length) {
    const legacyTable = getLegacyPipeTable(blocks, index);
    if (legacyTable) {
      rendered.push(<StoryTable key={String(blocks[index].id ?? index)} {...legacyTable.table}/>);
      index = legacyTable.end;
      continue;
    }
    const block = blocks[index];
    rendered.push(<Block key={String(block.id ?? index)} block={block} storyTitle={storyTitle} blockIndex={index}/>);
    index += 1;
  }
  return <>{rendered}</>;
}
export default function StoryReader({ story, relatedStories = [] }: { story: Story & { _id: string }; relatedStories?: Story[] }) {
  const { data: session, status: sessionStatus } = useSession();
  const readingMinutes = Math.max(1, estimateReadingMinutes(countStoryWords(story.content?.blocks)));
  const [readingProgress, setReadingProgress] = useState(0);
  const articleRef = useRef<HTMLElement>(null);
  const [activeHeading, setActiveHeading] = useState("");
  const [shareMessage, setShareMessage] = useState("");
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [commentsError, setCommentsError] = useState("");
  const [commentsRetry, setCommentsRetry] = useState(0);
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [liked, setLiked] = useState<boolean | null>(null);
  const [likeStatusKey, setLikeStatusKey] = useState<string | null>(null);
  const [likeLoadError, setLikeLoadError] = useState("");
  const [likeRetry, setLikeRetry] = useState(0);
  const [likeBusy, setLikeBusy] = useState(false);
  const [commentBusy, setCommentBusy] = useState(false);
  const [likeCount, setLikeCount] = useState<number | null>(typeof story.activity?.total_likes === "number" ? story.activity.total_likes : null);
  const [commentCount, setCommentCount] = useState<number | null>(typeof story.activity?.total_comments === "number" ? story.activity.total_comments : null);
  const [error, setError] = useState("");
  const authorId = (story.author as { _id?: string } | undefined)?._id;
  const canEditStory = Boolean(session?.user?.id && authorId && String(authorId) === session.user.id);
  const source = story.author as { personal_info?: { name?: string; username?: string } } | { name?: string; username?: string } | undefined;
  const author = (source && "personal_info" in source ? source.personal_info : source) as { name?: string; username?: string } | undefined;
  useEffect(() => {
    let frame = 0;
    const updateProgress = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const article = articleRef.current;
        if (!article) return;
        const headerHeight = document.querySelector("header")?.getBoundingClientRect().height ?? 72;
        const articleTop = article.getBoundingClientRect().top + window.scrollY;
        const articleBottom = articleTop + article.offsetHeight;
        const start = Math.max(0, articleTop - headerHeight);
        const end = Math.max(start + 1, articleBottom - window.innerHeight + headerHeight);
        const progress = Math.min(100, Math.max(0, ((window.scrollY - start) / (end - start)) * 100));
        setReadingProgress(Math.round(progress));
      });
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", updateProgress); window.removeEventListener("resize", updateProgress); };
  }, [story._id]);
  useEffect(() => {
    let active = true;
    setCommentsLoading(true);
    setCommentsError("");
    fetch("/api/v1/get-comment", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ blog_id: story._id, skip: 0 }) }).then(async (response) => {
      if (!response.ok) throw new Error("Comments could not be loaded.");
      return response.json();
    }).then(async (rows) => {
      if (!Array.isArray(rows)) throw new Error("Comments could not be loaded.");
      const hydrated = await Promise.all(rows.map(async (item: CommentItem) => {
        if (!item.children?.length) return { ...item, children: [] };
        const response = await fetch("/api/v1/get-replies", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ _id: item._id, skip: 0 }) });
        if (!response.ok) throw new Error("Replies could not be loaded.");
        const data = await response.json(); return { ...item, children: Array.isArray(data.replies) ? data.replies : [] };
      }));
      if (active) { setComments(hydrated); setCommentsLoading(false); }
    }).catch(() => { if (active) { setCommentsError("We couldn’t load the conversation."); setCommentsLoading(false); } });
    return () => { active = false; };
  }, [story._id, commentsRetry]);
  useEffect(() => {
    let active = true;
    if (sessionStatus === "loading") { setLikeStatusKey(null); return () => { active = false; }; }
    if (!session?.user) { setLiked(false); setLikeStatusKey(null); setLikeLoadError(""); return () => { active = false; }; }
    const key = `${session.user.id}:${story.blog_id}`;
    setLikeStatusKey(null);
    setLikeLoadError("");
    fetch("/api/v1/isLiked-by-user", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id3: story.blog_id }) }).then(async (response) => {
      if (!response.ok) throw new Error("Could not check your response status.");
      return response.json();
    }).then((data) => { if (active) { setLiked(Array.isArray(data.result) && data.result.length > 0); setLikeStatusKey(key); } }).catch(() => { if (active) setLikeLoadError("We couldn’t check your response status."); });
    return () => { active = false; };
  }, [sessionStatus, session?.user, story.blog_id, likeRetry]);
  const likeKey = session?.user?.id ? `${session.user.id}:${story.blog_id}` : null;
  const likeReady = sessionStatus === "unauthenticated" || Boolean(likeKey && likeStatusKey === likeKey);
  const toggleLike = async () => {
    if (!session?.user) { setError("Sign in to like this story."); return; }
    if (!likeReady || liked === null || likeBusy) return;
    setLikeBusy(true);
    try {
      const response = await fetch("/api/v1/like-blog", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ _id: story._id }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Your response could not be saved.");
      const nextLiked = Boolean(data.liked_by_user);
      if (likeCount !== null && liked !== nextLiked) setLikeCount((count) => count === null ? null : Math.max(0, count + (nextLiked ? 1 : -1)));
      setLiked(nextLiked);
      setError("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Your response could not be saved."); }
    finally { setLikeBusy(false); }
  };
  const addComment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError("");
    if (!session?.user) { setError("Sign in to join the conversation."); return; }
    if (commentBusy) return;
    setCommentBusy(true);
    try {
      const response = await fetch("/api/v1/add-comment", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ _id: story._id, comment: draft, ...(replyTo ? { replying_to: replyTo } : {}) }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Your note could not be sent.");
      const item: CommentItem = { _id: data._id, comment: data.comment, commentedAt: data.commentedAt, commented_by: { _id: session.user.id, personal_info: { name: session.user.name ?? "", username: session.user.username } }, children: [] };
      if (replyTo) setComments((current) => current.map((parent) => parent._id === replyTo ? { ...parent, children: [item, ...(parent.children ?? [])] } : parent)); else setComments((current) => [item, ...current]);
      setCommentCount((count) => count === null ? null : count + 1);
      setDraft(""); setReplyTo(null); setError("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Your note could not be sent."); }
    finally { setCommentBusy(false); }
  };
  const removeComment = async (comment: CommentItem, parentId?: string) => {
    const response = await fetch("/api/v1/delete-comment", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ _id: comment._id }) });
    const data = await response.json(); if (!response.ok) { setError(data.error); return; }
    if (parentId) setComments((current) => current.map((parent) => parent._id === parentId ? { ...parent, children: (parent.children ?? []).filter((child) => child._id !== comment._id) } : parent));
    else setComments((current) => current.filter((item) => item._id !== comment._id));
    const deletedCount = typeof data.deletedCount === "number" && Number.isSafeInteger(data.deletedCount) ? Math.max(1, data.deletedCount) : 1;
    setCommentCount((count) => count === null ? null : Math.max(0, count - deletedCount));
  };
  const canRemove = (comment: CommentItem) => Boolean(session?.user?.id && (session.user.id === comment.commented_by?._id || session.user.username === author?.username));
  const headings = (story.content?.blocks ?? []).flatMap((block, index) => {
    if (block.type !== "header") return [];
    const data = (block.data ?? {}) as Record<string, unknown>;
    const html = typeof data.text === "string" ? data.text : "";
    const label = html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
    return label ? [{ id: `story-section-${index}`, label, level: Math.min(4, Math.max(2, Number(data.level) || 2)) }] : [];
  });
  useEffect(() => {
    if (headings.length < 4) { setActiveHeading(""); return; }
    setActiveHeading(headings[0]?.id ?? "");
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]?.target instanceof HTMLElement) setActiveHeading(visible[0].target.id);
    }, { rootMargin: "-88px 0px -68% 0px", threshold: 0 });
    const observed = headings.map(({ id }) => document.getElementById(id)).filter((element): element is HTMLElement => element instanceof HTMLElement);
    observed.forEach((element) => observer.observe(element));
    return () => { observer.disconnect(); };
  }, [story._id, headings.length]);
  const commentRow = (comment: CommentItem, parentId?: string) => { const person = comment.commented_by?.personal_info; return <article key={comment._id} className="min-w-0 py-4"><div className="flex min-w-0 items-center gap-2 text-[12px]"><span className="min-w-0 truncate font-semibold text-[var(--ink-soft)]">{person?.name ?? person?.username ?? "Reader"}</span>{comment.commentedAt && <time className="shrink-0 text-[var(--muted)]">{new Date(comment.commentedAt).toLocaleDateString()}</time>}{session?.user && <button type="button" onClick={() => { setReplyTo(comment._id); setError(""); }} className="ml-auto min-h-11 shrink-0 px-2 text-[11px] font-medium text-[var(--terracotta)] hover:underline">Reply</button>}{canRemove(comment) && <button type="button" aria-label="Delete note" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]" onClick={() => void removeComment(comment, parentId)}><Trash2 size={14}/></button>}</div><p className="mt-2 break-words text-[14px] leading-6 text-[var(--ink-soft)]">{comment.comment}</p>{comment.children?.length ? <div className="ml-2 mt-2 min-w-0 border-l border-[var(--line)] pl-3 sm:ml-4 sm:pl-4">{comment.children.map((child) => commentRow(child, comment._id))}</div> : null}</article>; };
  return <>
    <div role="progressbar" aria-label="Reading progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={readingProgress} className="fixed inset-x-0 top-0 z-50 h-[2px] bg-transparent">
      <div aria-hidden="true" className="h-full origin-left bg-[var(--terracotta)] transition-[transform] duration-150" style={{ transform: `scaleX(${readingProgress / 100})` }}/>
    </div>
    <main className="shell pb-16 pt-6 sm:pb-20 sm:pt-8">
    <Link href="/stories" className="inline-flex min-h-11 items-center gap-2 text-[12px] text-[var(--muted)] hover:text-[var(--terracotta)]"><ArrowLeft size={15}/> Back to stories</Link>
    <div className="mx-auto mt-6 max-w-[850px] sm:mt-8"><div className="eyebrow mb-4">{story.tags?.[0] ?? "From the journal"}</div><h1 className="serif break-words text-[clamp(38px,6.4vw,74px)] leading-[1.02] tracking-[-.05em]">{story.title}</h1>
      {story.des && <p className="mt-5 max-w-[690px] text-[16px] leading-7 text-[var(--text-secondary)] sm:text-[17px] sm:leading-8">{story.des}</p>}
      <div className="mt-6 border-b border-[var(--line)] pb-5 text-[12px] text-[var(--muted)] sm:pb-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {author?.username && <Link href={`/user/${encodeURIComponent(author.username)}`} className="font-semibold text-[var(--ink-soft)] hover:text-[var(--terracotta)]">{author.name || author.username}</Link>}
          {story.publishedAt && <><span aria-hidden="true">·</span><time dateTime={story.publishedAt}>{new Date(story.publishedAt).toLocaleDateString("en", { month: "long", day: "numeric", year: "numeric" })}</time></>}
          <span aria-hidden="true">·</span><span>{readingMinutes} min read</span>
        </div>
        <div role="group" aria-label="Story actions" className="mt-3 flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={toggleLike} disabled={likeBusy || sessionStatus === "loading" || Boolean(session?.user && !likeReady)} className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 transition-colors disabled:cursor-wait disabled:opacity-60 ${liked ? "text-[var(--danger)]" : "text-[var(--ink-soft)] hover:bg-[var(--surface-muted)]"}`} aria-pressed={liked === true} aria-label={likeLoadError ? "Like status unavailable" : liked ? "Unlike this story" : "Like this story"}><Heart size={16}/>{likeBusy ? "Saving…" : session?.user && !likeReady && !likeLoadError ? "Checking…" : likeCount !== null ? likeCount : null}</button>
          {session?.user && likeLoadError && <button type="button" onClick={() => setLikeRetry((count) => count + 1)} className="min-h-11 rounded px-2 text-[11px] font-semibold text-[var(--danger)] underline" aria-label="Retry checking your like status">Retry</button>}
          <a href="#story-comment" className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 transition-colors hover:bg-[var(--surface-muted)]" aria-label={commentCount === null ? "Join the conversation" : `${commentCount} comments; jump to the conversation`}><MessageCircle size={16}/>{commentCount === null ? "Comments" : `${commentCount} comments`}</a>
          <button type="button" onClick={async () => {
            setShareMessage("");
            try {
              if (navigator.share) { await navigator.share({ title: story.title, url: window.location.href }); setShareMessage("Story shared."); }
              else { await navigator.clipboard.writeText(window.location.href); setShareMessage("Story link copied."); }
            } catch (cause) {
              if (cause instanceof DOMException && cause.name === "AbortError") return;
              try { await navigator.clipboard.writeText(window.location.href); setShareMessage("Story link copied."); }
              catch { setShareMessage("Copy this story’s address from your browser bar."); }
            }
          }} className="inline-flex min-h-11 items-center rounded-full px-3 text-[var(--ink-soft)] transition-colors hover:bg-[var(--surface-muted)]" aria-label="Share this story">Share</button>
          {canEditStory && <Link href={`/write/${encodeURIComponent(story.blog_id)}`} aria-label={`Edit ${story.title}`} title="Edit story" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--ink-soft)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--terracotta)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"><Pencil size={16}/></Link>}
        </div>
        {shareMessage && <p role="status" className="mt-1 text-[11px] text-[var(--muted)]">{shareMessage}</p>}
      </div>
      {headings.length >= 4 && <details className="mt-4 max-w-[720px] rounded-md border border-[var(--line)] px-4 py-3">
        <summary className="min-h-8 cursor-pointer py-1 text-[13px] font-semibold text-[var(--ink-soft)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]">In this story <span className="font-normal text-[var(--muted)]">· {headings.length} sections</span></summary>
        <nav aria-label="Table of contents" className="mt-2 border-t border-[var(--line)] pt-2"><ol className="grid gap-1">{headings.map((heading) => <li key={heading.id} style={{ paddingInlineStart: `${(heading.level - 2) * 12}px` }}><a href={`#${heading.id}`} aria-current={activeHeading === heading.id ? "location" : undefined} className="block min-h-11 rounded px-2 py-3 text-[12px] leading-5 text-[var(--muted)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--terracotta)] aria-[current=location]:font-semibold aria-[current=location]:text-[var(--terracotta)]">{heading.label}</a></li>)}</ol></nav>
      </details>}
      {story.banner && <img src={story.banner} alt={`Cover image for ${story.title}`} className="mt-6 max-h-[510px] w-full rounded-[5px] object-cover sm:mt-7"/>}
      <article id="story-content" ref={articleRef} className="story-body mx-auto mt-7 max-w-[720px] sm:mt-9"><StoryBlocks blocks={story.content?.blocks ?? []} storyTitle={story.title}/></article>
      <section className="mx-auto mt-10 max-w-[690px] border-t border-[var(--line)] pt-7 sm:mt-12"><div className="eyebrow">The conversation</div><h2 className="serif mt-2 text-[27px] sm:text-[28px]">A note from you</h2><form onSubmit={addComment} className="mt-4">{replyTo && <div className="mb-2 flex items-center justify-between gap-3 text-[11px] text-[var(--muted)]"><span>Replying to a reader</span><button type="button" className="min-h-9 shrink-0 px-2 text-[var(--terracotta)] underline" onClick={() => setReplyTo(null)}>Cancel reply</button></div>}<label htmlFor="story-comment" className="sr-only">{replyTo ? "Write a reply" : "Write a comment"}</label><textarea id="story-comment" aria-describedby="comment-guidance" className="field min-h-[108px] resize-y" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={replyTo ? "Write a thoughtful reply…" : "Add to the conversation…"} maxLength={4000}/><div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p id="comment-guidance" className="text-[11px] text-[var(--muted)]">Keep it thoughtful and kind.</p><button className="btn-primary !min-h-[40px]" disabled={!draft.trim() || commentBusy}>{commentBusy ? "Sending…" : "Send note"} <Send size={14}/></button></div></form>{error && <p role="alert" className="mt-3 rounded-md border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 text-[12px] text-[var(--danger)]">{error}</p>}
        {commentsLoading ? <p role="status" className="mt-6 text-sm text-[var(--muted)]">Loading the conversation…</p> : commentsError ? <div role="alert" className="mt-6 flex flex-wrap items-center gap-3 text-sm text-[var(--danger)]"><span>{commentsError}</span><button type="button" className="min-h-10 rounded px-2 font-semibold underline" onClick={() => { setCommentsLoading(true); setCommentsRetry((count) => count + 1); }}>Retry</button></div> : comments.length ? <div className="mt-6 divide-y divide-[var(--line)]">{comments.map((comment) => commentRow(comment))}</div> : <p className="mt-6 border-t border-[var(--line)] py-5 text-sm text-[var(--muted)]">No notes yet. Start a thoughtful conversation.</p>}
      </section>
      {relatedStories.length > 0 && <section className="mx-auto mt-12 max-w-[850px] border-t border-[var(--line)] pt-8 sm:mt-14"><div className="eyebrow">Keep reading</div><h2 className="serif mb-6 mt-2 text-[30px]">Related stories</h2><div className="grid gap-7">{relatedStories.map((related) => <StoryCard key={related.blog_id} story={related}/>)}</div></section>}
    </div>
    </main>
  </>;
}
