"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { ArrowLeft, Heart, MessageCircle, Send, Trash2 } from "runeicons-react";
import StoryCard from "@/components/StoryCard";
import type { Story } from "@/types/blog";

type Person = { _id?: string; personal_info?: { name?: string; username?: string; profile_img?: string } };
type CommentItem = { _id: string; comment: string; commentedAt?: string; commented_by?: Person; children?: CommentItem[] };
function Block({ block }: { block: Record<string, unknown> }) {
  const data = (block.data ?? {}) as Record<string, unknown>;
  const text = typeof data.text === "string" ? data.text : "";
  if (block.type === "header") { const level = Math.min(4, Math.max(2, Number(data.level) || 2)); const className = "serif my-8 text-3xl leading-tight"; if (level === 2) return <h2 className={className} dangerouslySetInnerHTML={{ __html: text }}/>; if (level === 3) return <h3 className={className} dangerouslySetInnerHTML={{ __html: text }}/>; return <h4 className={className} dangerouslySetInnerHTML={{ __html: text }}/>; }
  if (block.type === "quote") return <blockquote className="serif my-8 border-l-2 border-[var(--moss)] pl-5 text-2xl italic leading-relaxed text-[#42594b]" dangerouslySetInnerHTML={{ __html: text }}/>;
  if (block.type === "image") { const file = data.file as { url?: string } | undefined; return file?.url?.startsWith("https://") ? <figure className="my-8"><img src={file.url} alt={String(data.caption ?? "")} className="mx-auto max-h-[580px] w-full rounded-[4px] object-cover"/><figcaption className="mt-2 text-center text-xs text-[#7b837a]">{String(data.caption ?? "")}</figcaption></figure> : null; }
  if (block.type === "list") { const items = Array.isArray(data.items) ? data.items as Array<string | { content?: string }> : []; const List = data.style === "ordered" ? "ol" : "ul"; return <List className={`my-6 space-y-2 pl-6 leading-8 ${data.style === "ordered" ? "list-decimal" : "list-disc"}`}>{items.map((item, i) => <li key={i} dangerouslySetInnerHTML={{ __html: typeof item === "string" ? item : item.content ?? "" }}/>)}</List>; }
  if (block.type === "code") return <pre className="my-6 overflow-x-auto rounded bg-[#e9ece6] p-4 text-sm"><code>{String(data.code ?? text.replace(/<[^>]*>/g, ""))}</code></pre>;
  if (block.type === "delimiter") return <hr className="my-8 mx-auto max-w-[130px] border-0 border-t border-[#c9d0c9]"/>;
  return text ? <p className="story-body my-5 text-[17px] leading-[1.9] text-[#303b33]" dangerouslySetInnerHTML={{ __html: text }}/> : null;
}
export default function StoryReader({ story, relatedStories = [] }: { story: Story & { _id: string }; relatedStories?: Story[] }) {
  const { data: session } = useSession();
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [liked, setLiked] = useState(false);
  const [error, setError] = useState("");
  const source = story.author as { personal_info?: { name?: string; username?: string } } | { name?: string; username?: string } | undefined;
  const author = (source && "personal_info" in source ? source.personal_info : source) as { name?: string; username?: string } | undefined;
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
  const commentRow = (comment: CommentItem, parentId?: string) => { const person = comment.commented_by?.personal_info; return <article key={comment._id} className="py-4"><div className="flex items-center gap-2 text-[12px]"><span className="font-semibold text-[#47564b]">{person?.name ?? person?.username ?? "Reader"}</span>{comment.commentedAt && <time className="text-[#8b9289]">{new Date(comment.commentedAt).toLocaleDateString()}</time>}{session?.user && <button onClick={() => { setReplyTo(comment._id); setError(""); }} className="ml-auto text-[11px] font-medium text-[var(--moss)] hover:underline">Reply</button>}{canRemove(comment) && <button aria-label="Delete note" className="text-[#8b9289] hover:text-[#a34534]" onClick={() => void removeComment(comment, parentId)}><Trash2 size={14}/></button>}</div><p className="mt-2 text-[14px] leading-6 text-[#4c574e]">{comment.comment}</p>{comment.children?.length ? <div className="ml-4 mt-2 border-l border-[#dfe3dc] pl-4">{comment.children.map((child) => commentRow(child, comment._id))}</div> : null}</article>; };
  return <main className="shell pb-20 pt-8">
    <Link href="/stories" className="inline-flex items-center gap-2 text-[12px] text-[#747c74] hover:text-[var(--moss)]"><ArrowLeft size={15}/> Back to stories</Link>
    <div className="mx-auto mt-8 max-w-[850px]"><div className="eyebrow mb-4">{story.tags?.[0] ?? "From the journal"}</div><h1 className="serif text-[clamp(38px,6.4vw,74px)] leading-[1.02] tracking-[-.05em]">{story.title}</h1>
      {story.des && <p className="mt-5 max-w-[690px] text-[17px] leading-8 text-[#69736b]">{story.des}</p>}
      <div className="mt-6 flex flex-wrap items-center gap-3 border-b border-[var(--line)] pb-6 text-[12px] text-[#778078]">{author?.username && <Link href={`/user/${encodeURIComponent(author.username)}`} className="font-semibold text-[#465a4d]">{author.name || author.username}</Link>}{story.publishedAt && <><span>·</span><time dateTime={story.publishedAt}>{new Date(story.publishedAt).toLocaleDateString("en", { month: "long", day: "numeric", year: "numeric" })}</time></>}<span className="ml-auto flex items-center gap-3"><button onClick={toggleLike} className={`inline-flex items-center gap-1.5 ${liked ? "text-[#a14a3b]" : "hover:text-[var(--moss)]"}`} aria-pressed={liked}><Heart size={16}/>{story.activity?.total_likes ?? 0}</button><span className="inline-flex items-center gap-1.5"><MessageCircle size={16}/>{story.activity?.total_comments ?? comments.length}</span></span></div>
      {story.banner && <img src={story.banner} alt="" className="mt-7 max-h-[510px] w-full rounded-[4px] object-cover"/>}
      <article className="story-body mx-auto mt-9 max-w-[690px]">{(story.content?.blocks ?? []).map((block, index) => <Block key={String(block.id ?? index)} block={block}/>)}</article>
      <section className="mx-auto mt-12 max-w-[690px] border-t border-[var(--line)] pt-7"><h2 className="serif text-[28px]">A note from you</h2><form onSubmit={addComment} className="mt-4">{replyTo && <div className="mb-2 flex items-center justify-between text-[11px] text-[#6d786f]"><span>Replying to a reader</span><button type="button" className="text-[var(--moss)] underline" onClick={() => setReplyTo(null)}>Cancel reply</button></div>}<textarea className="field min-h-[108px] resize-y" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={replyTo ? "Write a thoughtful reply…" : "Add to the conversation…"} maxLength={4000}/><div className="mt-3 flex items-center justify-between"><p className="text-[11px] text-[#8b9289]">Keep it thoughtful and kind.</p><button className="btn-primary !min-h-[38px]">Send note <Send size={14}/></button></div></form>{error && <p role="alert" className="mt-3 text-[12px] text-[#a34534]">{error}</p>}
        <div className="mt-7 divide-y divide-[var(--line)]">{comments.map((comment) => commentRow(comment))}</div>
      </section>
      {relatedStories.length > 0 && <section className="mx-auto mt-14 max-w-[850px] border-t border-[var(--line)] pt-8"><div className="eyebrow">Keep reading</div><h2 className="serif mb-6 mt-2 text-[30px]">Related stories</h2><div className="grid gap-7">{relatedStories.map((related) => <StoryCard key={related.blog_id} story={related}/>)}</div></section>}
    </div>
  </main>;
}
