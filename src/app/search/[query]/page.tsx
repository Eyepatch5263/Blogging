import Link from "next/link";
import type { Metadata } from "next";
import { connectDB } from "@/lib/db";
import { Blog, User } from "@/lib/models";
import { storyTopics } from "@/lib/topics";
import StoryCard from "@/components/StoryCard";
import type { Author, Story } from "@/types/blog";

type SearchSort = "relevant" | "latest" | "popular";
type SearchParams = Promise<{ sort?: string; topic?: string }>;

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function generateMetadata({ params }: { params: Promise<{ query: string }> }): Promise<Metadata> {
  return { title: `Search: ${(await params).query}` };
}

function relevance(story: Story, query: RegExp): number {
  const title = story.title ?? "";
  const description = story.des ?? "";
  const tags = story.tags ?? [];
  const content = JSON.stringify(story.content?.blocks ?? []);
  const author = story.author ? ("personal_info" in story.author ? story.author.personal_info : story.author as Author) : undefined;
  const writer = `${author?.name ?? ""} ${author?.username ?? ""}`;
  return (query.test(title) ? 6 : 0)
    + (title.toLowerCase().startsWith(query.source.toLowerCase()) ? 2 : 0)
    + (query.test(writer) ? 5 : 0)
    + (query.test(tags.join(" ")) ? 4 : 0)
    + (query.test(description) ? 3 : 0)
    + (query.test(content) ? 1 : 0);
}

export default async function SearchPage({ params, searchParams }: { params: Promise<{ query: string }>; searchParams: SearchParams }) {
  const [{ query: raw }, filters] = await Promise.all([params, searchParams]);
  const query = raw.slice(0, 80);
  const sort: SearchSort = filters.sort === "latest" || filters.sort === "popular" ? filters.sort : "relevant";
  const topic = typeof filters.topic === "string" ? filters.topic.trim().slice(0, 40) : "";
  const expression = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  let stories: Story[] = [];
  let authors: Array<{ _id?: unknown; personal_info: { name: string; username: string; profile_img: string; bio?: string } }> = [];
  let failed = false;
  try {
    await connectDB();
    const writerMatches = await User.find({ $or: [{ "personal_info.username": expression }, { "personal_info.name": expression }] }).select("personal_info.name personal_info.username personal_info.profile_img personal_info.bio").sort({ "personal_info.name": 1 }).limit(250).lean() as unknown as typeof authors;
    const storyCriteria = {
      draft: false,
      ...(topic ? { tags: topic } : {}),
      $or: [
        { title: expression },
        { des: expression },
        { tags: expression },
        { "content.blocks.data.text": expression },
        { "content.blocks.data.code": expression },
        { "content.blocks.data.caption": expression },
        { "content.blocks.data.items": expression },
        ...(writerMatches.length ? [{ author: { $in: writerMatches.map((author) => author._id) } }] : []),
      ],
    };
    const matches = await Blog.find(storyCriteria).populate("author", "personal_info.name personal_info.username personal_info.profile_img").sort(sort === "popular" ? { "activity.total_reads": -1, "activity.total_likes": -1, publishedAt: -1 } : { publishedAt: -1 }).limit(50).lean() as unknown as Story[];
    stories = sort === "relevant"
      ? matches.sort((first, second) => relevance(second, expression) - relevance(first, expression) || new Date(second.publishedAt ?? 0).getTime() - new Date(first.publishedAt ?? 0).getTime()).slice(0, 15)
      : matches.slice(0, 15);
    authors = writerMatches.slice(0, 8);
  } catch {
    failed = true;
  }
  const base = `/search/${encodeURIComponent(query)}`;
  return <main className="shell min-h-[70vh] py-8 sm:py-10">
    <div className="eyebrow">The journal index</div>
    <h1 className="serif mt-3 break-words text-[clamp(36px,6vw,58px)] leading-tight tracking-[-.05em] [overflow-wrap:anywhere]">Results for “{query}”</h1>
    <nav className="mt-5 flex flex-wrap items-center gap-2" aria-label="Sort search results">
      <span className="mr-1 text-[12px] text-[var(--muted)]">Sort by</span>
      {(["relevant", "latest", "popular"] as const).map((value) => <Link key={value} href={`${base}?sort=${value}${topic ? `&topic=${encodeURIComponent(topic)}` : ""}`} aria-current={sort === value ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-full border px-3.5 text-[12px] capitalize transition-colors ${sort === value ? "border-[var(--terracotta)] bg-[var(--terracotta-soft)] font-semibold text-[var(--terracotta)]" : "border-[var(--line)] text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"}`}>{value}</Link>)}
    </nav>
    <form action={base} method="get" className="mt-3 flex flex-wrap items-end gap-2" aria-label="Filter stories by topic">
      <input type="hidden" name="sort" value={sort}/>
      <label htmlFor="search-topic" className="flex min-h-10 items-center gap-2 text-[12px] text-[var(--muted)]">Topic
        <select id="search-topic" name="topic" defaultValue={topic} className="min-h-10 max-w-[240px] rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 text-[12px] text-[var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]">
          <option value="">All topics</option>
          {storyTopics.map(({ label, tag }) => <option key={tag} value={tag}>{label}</option>)}
        </select>
      </label>
      <button type="submit" className="btn-outline min-h-11 !rounded-md !px-3 text-[12px]">Apply topic</button>
    </form>
    <div className="mt-8 grid gap-10 lg:mt-9 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-12">
      <section className="min-w-0" aria-labelledby="search-stories-title">
        <h2 id="search-stories-title" className="serif mb-5 text-[26px]">Stories</h2>
        {stories.length ? <div className="grid gap-7">{stories.map((story) => <StoryCard key={story.blog_id} story={story}/>)}</div> : <div className="border-t border-[var(--line)] py-7"><p className="text-[14px] leading-6 text-[var(--text-secondary)]">{failed ? "We couldn’t load these results just now." : "No stories match that search yet."}</p><p className="mt-2 text-[13px] text-[var(--muted)]">Try a different title, writer, topic, or phrase from the story.</p><Link href="/stories" className="mt-4 inline-flex min-h-10 items-center text-[13px] font-semibold text-[var(--terracotta)]">Explore all stories <span aria-hidden="true" className="ml-2">→</span></Link></div>}
      </section>
      <aside className="min-w-0 border-t border-[var(--line)] pt-7 lg:border-t-0 lg:pt-0" aria-labelledby="search-writers-title"><h2 id="search-writers-title" className="serif mb-5 text-[26px]">Writers</h2>{authors.length ? <div className="grid gap-4">{authors.map((author) => <Link key={author.personal_info.username} href={`/user/${encodeURIComponent(author.personal_info.username)}`} className="flex min-h-14 min-w-0 items-center gap-3 rounded-md p-2 transition-colors hover:bg-[var(--surface-muted)]"><img src={author.personal_info.profile_img || "/favicon.svg"} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover"/><span className="min-w-0"><span className="block truncate text-[13px] font-semibold">{author.personal_info.name}</span><span className="block truncate text-[12px] text-[var(--text-tertiary)]">@{author.personal_info.username}</span>{author.personal_info.bio && <span className="mt-1 line-clamp-2 text-[12px] leading-5 text-[var(--muted)]">{author.personal_info.bio}</span>}</span></Link>)}</div> : <p className="text-[14px] text-[var(--muted)]">{failed ? "We couldn’t load writer results just now." : "No writers found."}</p>}</aside>
    </div>
  </main>;
}
