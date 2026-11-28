"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { ArrowLeft, Heart, MessageCircle, Send, Trash2 } from "runeicons-react";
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
function Block({ block }: { block: Record<string, unknown> }) {
  const data = (block.data ?? {}) as Record<string, unknown>;
  const text = typeof data.text === "string" ? data.text : "";
  const table = getStructuredTable(block);
  if (table) return <StoryTable {...table}/>;
  if (block.type === "header") { const level = Math.min(4, Math.max(2, Number(data.level) || 2)); const className = "serif my-8 text-[clamp(25px,5vw,32px)] leading-tight"; if (level === 2) return <h2 className={className} dangerouslySetInnerHTML={{ __html: text }}/>; if (level === 3) return <h3 className={className} dangerouslySetInnerHTML={{ __html: text }}/>; return <h4 className={className} dangerouslySetInnerHTML={{ __html: text }}/>; }
  if (block.type === "quote") return <blockquote className="serif my-8 border-l-2 border-[var(--terracotta)] pl-5 text-[22px] italic leading-relaxed text-[var(--quote)]" dangerouslySetInnerHTML={{ __html: text }}/>;
  if (block.type === "image") { const file = data.file as { url?: string } | undefined; return file?.url?.startsWith("https://") ? <figure className="my-8"><img src={file.url} alt={String(data.caption ?? "")} className="mx-auto max-h-[580px] max-w-full rounded-[10px] object-contain"/><figcaption className="mt-2 text-center text-xs text-[var(--muted)]">{String(data.caption ?? "")}</figcaption></figure> : null; }
  if (block.type === "list") { const items = Array.isArray(data.items) ? data.items as Array<string | { content?: string }> : []; const List = data.style === "ordered" ? "ol" : "ul"; return <List className={`my-6 space-y-2 pl-6 leading-8 ${data.style === "ordered" ? "list-decimal" : "list-disc"}`}>{items.map((item, index) => <li key={index} dangerouslySetInnerHTML={{ __html: typeof item === "string" ? item : item.content ?? "" }}/>)}</List>; }
  if (block.type === "code" || block.type === "mermaid") {
    const diagram = extractMermaidBlock(block);
    if (diagram.isMermaid) return <MermaidDiagram source={diagram.source}/>;
    return <StoryCodeBlock code={diagram.code || text.replace(/<[^>]*>/g, "")} language={data.language ?? data.lang ?? block.language ?? block.lang}/>;
  }
  if (block.type === "delimiter") return <hr className="mx-auto my-8 max-w-[130px] border-0 border-t border-[var(--border-strong)]"/>;
  return text ? <p className="story-body my-5 text-[18px] leading-[1.8] text-[var(--ink-soft)] sm:text-[19px]" dangerouslySetInnerHTML={{ __html: text }}/> : null;
}
function StoryBlocks({ blocks }: { blocks: Array<Record<string, unknown>> }) {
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
    rendered.push(<Block key={String(block.id ?? index)} block={block}/>);
    index += 1;
  }
  return <>{rendered}</>;
}
export default function StoryReader({ story, relatedStories = [] }: { story: Story & { _id: string }; relatedStories?: Story[] }) {
  const { data: session } = useSession();
  const readingMinutes = Math.max(1, estimateReadingMinutes(countStoryWords(story.content?.blocks)));
  const [readingProgress, setReadingProgress] = useState(0);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [liked, setLiked] = useState(false);
  const [error, setError] = useState("");
  const source = story.author as { personal_info?: { name?: string; username?: string } } | { name?: string; username?: string } | undefined;
  const author = (source && "personal_info" in source ? source.personal_info : source) as { name?: string; username?: string } | undefined;
  useEffect(() => {
    let frame = 0;
    const updateProgress = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        setReadingProgress(scrollable > 0 ? Math.min(100, Math.max(0, Math.round((window.scrollY / scrollable) * 100))) : 100);
      });
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", updateProgress); window.removeEventListener("resize", updateProgress); };
  }, [story._id]);
  useEffect(() => {
    let active = true;
    fetch("/api/v1/get-comment", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ blog_id: story._id, skip: 0 }) }).then((response) => response.json()).then(async (rows) => {
      if (!Array.isArray(rows)) return;
      const hydrated = await Promise.all(rows.map(async (item: CommentItem) => {
        if (!item.children?.length) return { ...item, children: [] };
        const response = await fetch("/api/v1/get-replies", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ _id: item._id, skip: 0 }) });
        const data = await response.json(); return { ...item, children: Array.isArray(data.replies) ? data.replies : [] };
      }));
      if (active) setComments(hydrated);
    }).catch(() => { if (active) setComments([]); });
    return () => { active = false; };
  }, [story._id]);
  useEffect(() => { if (session?.user) fetch("/api/v1/isLiked-by-user", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id3: story.blog_id }) }).then((response) => response.json()).then((data) => setLiked(Array.isArray(data.result) && data.result.length > 0)).catch(() => undefined); }, [session?.user, story.blog_id]);
  const toggleLike = async () => {
    if (!session?.user) { setError("Sign in to like this story."); return; }
    const response = await fetch("/api/v1/like-blog", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ _id: story._id }) });
    const data = await response.json(); if (!response.ok) { setError(data.error); return; } setLiked(Boolean(data.liked_by_user));
  };
  const addComment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError("");
    if (!session?.user) { setError("Sign in to join the conversation."); return; }
    const response = await fetch("/api/v1/add-comment", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ _id: story._id, comment: draft, ...(replyTo ? { replying_to: replyTo } : {}) }) });
    const data = await response.json(); if (!response.ok) { setError(data.error); return; }
    const item: CommentItem = { _id: data._id, comment: data.comment, commentedAt: data.commentedAt, commented_by: { _id: session.user.id, personal_info: { name: session.user.name ?? "", username: session.user.username } }, children: [] };
    if (replyTo) setComments((current) => current.map((parent) => parent._id === replyTo ? { ...parent, children: [item, ...(parent.children ?? [])] } : parent)); else setComments((current) => [item, ...current]);
    setDraft(""); setReplyTo(null);
  };
  const removeComment = async (comment: CommentItem, parentId?: string) => {
    const response = await fetch("/api/v1/delete-comment", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ _id: comment._id }) });
    const data = await response.json(); if (!response.ok) { setError(data.error); return; }
    if (parentId) setComments((current) => current.map((parent) => parent._id === parentId ? { ...parent, children: (parent.children ?? []).filter((child) => child._id !== comment._id) } : parent));
    else setComments((current) => current.filter((item) => item._id !== comment._id));
  };
  const canRemove = (comment: CommentItem) => Boolean(session?.user?.id && (session.user.id === comment.commented_by?._id || session.user.username === author?.username));
  const commentRow = (comment: CommentItem, parentId?: string) => { const person = comment.commented_by?.personal_info; return <article key={comment._id} className="min-w-0 py-4"><div className="flex min-w-0 items-center gap-2 text-[12px]"><span className="min-w-0 truncate font-semibold text-[var(--ink-soft)]">{person?.name ?? person?.username ?? "Reader"}</span>{comment.commentedAt && <time className="shrink-0 text-[var(--muted)]">{new Date(comment.commentedAt).toLocaleDateString()}</time>}{session?.user && <button type="button" onClick={() => { setReplyTo(comment._id); setError(""); }} className="ml-auto min-h-9 shrink-0 px-2 text-[11px] font-medium text-[var(--terracotta)] hover:underline">Reply</button>}{canRemove(comment) && <button type="button" aria-label="Delete note" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]" onClick={() => void removeComment(comment, parentId)}><Trash2 size={14}/></button>}</div><p className="mt-2 break-words text-[14px] leading-6 text-[var(--ink-soft)]">{comment.comment}</p>{comment.children?.length ? <div className="ml-2 mt-2 min-w-0 border-l border-[var(--line)] pl-3 sm:ml-4 sm:pl-4">{comment.children.map((child) => commentRow(child, comment._id))}</div> : null}</article>; };
  return <>
    <div role="progressbar" aria-label="Reading progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={readingProgress} className="fixed inset-x-0 top-0 z-50 h-[2px] bg-transparent">
      <div aria-hidden="true" className="h-full origin-left bg-[var(--terracotta)] transition-[transform] duration-150" style={{ transform: `scaleX(${readingProgress / 100})` }}/>
    </div>
    <main className="shell pb-16 pt-6 sm:pb-20 sm:pt-8">
    <Link href="/stories" className="inline-flex min-h-10 items-center gap-2 text-[12px] text-[var(--muted)] hover:text-[var(--terracotta)]"><ArrowLeft size={15}/> Back to stories</Link>
    <div className="mx-auto mt-6 max-w-[850px] sm:mt-8"><div className="eyebrow mb-4">{story.tags?.[0] ?? "From the journal"}</div><h1 className="serif break-words text-[clamp(38px,6.4vw,74px)] leading-[1.02] tracking-[-.05em]">{story.title}</h1>
      {story.des && <p className="mt-5 max-w-[690px] text-[16px] leading-7 text-[var(--text-secondary)] sm:text-[17px] sm:leading-8">{story.des}</p>}
      <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-[var(--line)] pb-5 text-[12px] text-[var(--muted)] sm:pb-6">{author?.username && <Link href={`/user/${encodeURIComponent(author.username)}`} className="font-semibold text-[var(--ink-soft)] hover:text-[var(--terracotta)]">{author.name || author.username}</Link>}{story.publishedAt && <><span aria-hidden="true">·</span><time dateTime={story.publishedAt}>{new Date(story.publishedAt).toLocaleDateString("en", { month: "long", day: "numeric", year: "numeric" })}</time></>}<span aria-hidden="true">·</span><span>{readingMinutes} min read</span><span className="flex w-full items-center gap-2 sm:ml-auto sm:w-auto sm:gap-3"><button type="button" onClick={toggleLike} className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 transition-colors ${liked ? "text-[var(--danger)]" : "text-[var(--ink-soft)] hover:bg-[var(--surface-muted)]"}`} aria-pressed={liked} aria-label={liked ? "Unlike this story" : "Like this story"}><Heart size={16}/>{story.activity?.total_likes ?? 0}</button><span className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3"><MessageCircle size={16}/>{story.activity?.total_comments ?? comments.length}</span></span></div>
      {story.banner && <img src={story.banner} alt="" className="mt-6 max-h-[510px] w-full rounded-[5px] object-cover sm:mt-7"/>}
      <article className="story-body mx-auto mt-7 max-w-[720px] sm:mt-9"><StoryBlocks blocks={story.content?.blocks ?? []}/></article>
      <section className="mx-auto mt-10 max-w-[690px] border-t border-[var(--line)] pt-7 sm:mt-12"><div className="eyebrow">The conversation</div><h2 className="serif mt-2 text-[27px] sm:text-[28px]">A note from you</h2><form onSubmit={addComment} className="mt-4">{replyTo && <div className="mb-2 flex items-center justify-between gap-3 text-[11px] text-[var(--muted)]"><span>Replying to a reader</span><button type="button" className="min-h-9 shrink-0 px-2 text-[var(--terracotta)] underline" onClick={() => setReplyTo(null)}>Cancel reply</button></div>}<textarea className="field min-h-[108px] resize-y" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={replyTo ? "Write a thoughtful reply…" : "Add to the conversation…"} maxLength={4000}/><div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p className="text-[11px] text-[var(--muted)]">Keep it thoughtful and kind.</p><button className="btn-primary !min-h-[40px]" disabled={!draft.trim()}>Send note <Send size={14}/></button></div></form>{error && <p role="alert" className="mt-3 rounded-md border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 text-[12px] text-[var(--danger)]">{error}</p>}
        <div className="mt-6 divide-y divide-[var(--line)]">{comments.map((comment) => commentRow(comment))}</div>
      </section>
      {relatedStories.length > 0 && <section className="mx-auto mt-12 max-w-[850px] border-t border-[var(--line)] pt-8 sm:mt-14"><div className="eyebrow">Keep reading</div><h2 className="serif mb-6 mt-2 text-[30px]">Related stories</h2><div className="grid gap-7">{relatedStories.map((related) => <StoryCard key={related.blog_id} story={related}/>)}</div></section>}
    </div>
    </main>
  </>;
}
