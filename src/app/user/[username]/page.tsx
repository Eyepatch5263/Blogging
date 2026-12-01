import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowUpRight, CircleUser, FilePenLine } from "runeicons-react";
import { connectDB } from "@/lib/db";
import { Blog, User } from "@/lib/models";
import StoryCard from "@/components/StoryCard";
import type { Story } from "@/types/blog";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> { return { title: `Writer ${(await params).username}` }; }
export default async function UserPage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  await connectDB();
  const profile = await User.findOne({ "personal_info.username": username.toLowerCase() }).select("personal_info.name personal_info.username personal_info.bio personal_info.profile_img social_links account_info").lean();
  if (!profile) notFound();
  const stories = await Blog.find({ author: profile._id, draft: false }).populate("author", "personal_info.name personal_info.username personal_info.profile_img").sort({ publishedAt: -1 }).select("blog_id title des banner tags activity publishedAt content").limit(20).lean() as unknown as Story[];
  const info = profile.personal_info;
  const stats = [
    typeof profile.account_info?.total_posts === "number" ? `${profile.account_info.total_posts} published stories` : null,
    typeof profile.account_info?.total_reads === "number" ? `${profile.account_info.total_reads} reads` : null,
  ].filter((value): value is string => value !== null);
  return <main className="shell min-h-[70vh] py-10"><Link href="/stories" className="inline-flex items-center gap-2 text-[12px] text-[var(--muted)]"><ArrowUpRight size={14}/> All stories</Link><section className="mt-7 grid gap-7 border-b border-[var(--line)] pb-9 sm:grid-cols-[120px_1fr] sm:items-center"><div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-[var(--terracotta-soft)] text-[var(--terracotta)]">{info.profile_img ? <img src={info.profile_img} alt="" className="h-full w-full object-cover"/> : <CircleUser size={40}/>}</div><div><div className="eyebrow">Writer</div><h1 className="serif mt-2 text-[clamp(32px,5vw,54px)] leading-tight">{info.name}</h1><p className="mt-1 text-[13px] text-[var(--muted)]">@{info.username}</p>{info.bio && <p className="mt-4 max-w-[620px] text-[14px] leading-7 text-[var(--text-secondary)]">{info.bio}</p>}{stats.length > 0 && <p className="mt-3 text-[11px] text-[var(--muted)]">{stats.join(" · ")}</p>}</div></section><section className="py-8"><div className="eyebrow mb-2">From this writer</div><h2 className="serif mb-6 text-[30px]">Published stories</h2>{stories.length ? <div className="grid gap-7">{stories.map((story) => <StoryCard key={story.blog_id} story={story}/>)}</div> : <div className="border-t border-[var(--line)] py-7 text-sm text-[var(--muted)]">No published stories yet.</div>}</section><Link href="/write" className="btn-outline"><FilePenLine size={15}/> Write your own story</Link></main>;
}
