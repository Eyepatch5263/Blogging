import Link from "next/link";
import type { Metadata } from "next";
import { connectDB } from "@/lib/db";
import { Blog, User } from "@/lib/models";
import StoryCard from "@/components/StoryCard";
import type { Story } from "@/types/blog";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export async function generateMetadata({ params }: { params: Promise<{ query: string }> }): Promise<Metadata> { return { title: `Search: ${(await params).query}` }; }
export default async function SearchPage({ params }: { params: Promise<{ query: string }> }) {
  const { query: raw } = await params; const query = decodeURIComponent(raw).slice(0, 80);
  let stories: Story[] = []; let authors: Array<{ personal_info: { name: string; username: string; profile_img: string; bio?: string } }> = [];
  try { await connectDB(); const regex = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"); [stories, authors] = await Promise.all([Blog.find({ draft: false, title: regex }).populate("author", "personal_info.name personal_info.username personal_info.profile_img").sort({ publishedAt: -1 }).limit(15).lean() as unknown as Promise<Story[]>, User.find({ $or: [{ "personal_info.username": regex }, { "personal_info.name": regex }] }).select("personal_info.name personal_info.username personal_info.profile_img personal_info.bio").limit(8).lean() as unknown as Promise<typeof authors>]); } catch { /* Render the no-results state while the database is being connected. */ }
  return <main className="shell min-h-[70vh] py-10"><div className="eyebrow">The journal index</div><h1 className="serif mt-3 text-[clamp(36px,6vw,58px)] leading-tight tracking-[-.05em]">Results for “{query}”</h1><div className="mt-9 grid gap-12 lg:grid-cols-[minmax(0,1fr)_280px]"><section><h2 className="serif mb-5 text-[26px]">Stories</h2>{stories.length ? <div className="grid gap-7">{stories.map((story) => <StoryCard key={story.blog_id} story={story}/>)}</div> : <p className="border-t border-[var(--line)] py-6 text-sm text-[#7a827a]">No stories match that search yet.</p>}</section><aside><h2 className="serif mb-5 text-[26px]">Writers</h2>{authors.length ? <div className="grid gap-4">{authors.map((author) => <Link key={author.personal_info.username} href={`/user/${encodeURIComponent(author.personal_info.username)}`} className="flex items-center gap-3"><img src={author.personal_info.profile_img || "/favicon.svg"} alt="" className="h-10 w-10 rounded-full object-cover"/><span><span className="block text-[13px] font-semibold">{author.personal_info.name}</span><span className="text-[11px] text-[#818981]">@{author.personal_info.username}</span></span></Link>)}</div> : <p className="text-sm text-[#7a827a]">No writers found.</p>}</aside></div></main>;
}
