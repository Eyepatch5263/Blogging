import Link from "next/link";
import { ArrowUpRight, Clock, Heart } from "runeicons-react";
import type { Author, Story } from "@/types/blog";
import { countStoryWords, estimateReadingMinutes } from "@/lib/reading-time";

function authorOf(story: Story): Author {
  const author = story.author as { personal_info?: Author } | Author | undefined;
  if (!author) return {};
  if ("personal_info" in author && author.personal_info) return author.personal_info;
  return author as Author;
}
function readingTime(story: Story) {
  const words = countStoryWords(story.content?.blocks);
  return `${Math.max(1, estimateReadingMinutes(words))} min read`;
}
export default function StoryCard({ story, featured = false }: { story: Story; featured?: boolean }) {
  const author = authorOf(story);
  const cover = story.banner || "/editorial-cover.png";
  return <article className={`story-card group min-w-0 ${featured ? "grid gap-6 sm:grid-cols-[1.12fr_.88fr] sm:items-center sm:gap-7" : "grid gap-4 sm:grid-cols-[150px_1fr] sm:gap-5"}`}>
    <Link href={`/blog/${encodeURIComponent(story.blog_id)}`} className={`story-cover rounded-[10px] ${featured ? "aspect-[1.52] sm:aspect-[1.32]" : "order-2 aspect-[1.7] sm:order-1 sm:aspect-[1.38]"}`} aria-label={`Read ${story.title}`}><img src={cover} alt="" loading="lazy"/></Link>
    <div className={`min-w-0 ${featured ? "py-1" : "order-1 sm:order-2"}`}>
      <div className="mb-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[var(--muted)]">
        {author.username && <Link href={`/user/${encodeURIComponent(author.username)}`} className="font-semibold text-[var(--ink-soft)] hover:text-[var(--terracotta)] hover:underline">{author.name || author.username}</Link>}
        {story.publishedAt && <><span className="h-1 w-1 rounded-full bg-[var(--text-tertiary)]"/><time dateTime={story.publishedAt}>{new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(story.publishedAt))}</time></>}
      </div>
      <Link href={`/blog/${encodeURIComponent(story.blog_id)}`} className="block"><h2 className={`serif break-words font-medium leading-[1.1] tracking-[-.035em] transition-colors group-hover:text-[var(--terracotta)] ${featured ? "text-[clamp(30px,4.2vw,50px)]" : "text-[23px] sm:text-[24px]"}`}>{story.title}</h2></Link>
      {story.des && <p className={`mt-3 max-w-[58ch] text-[var(--text-secondary)] ${featured ? "text-[14px] leading-7 sm:text-[15px]" : "line-clamp-2 text-[13px] leading-6"}`}>{story.des}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        {story.tags?.slice(0, 1).map((tag) => <Link key={tag} href={`/search/${encodeURIComponent(tag)}`} className="tag">{tag}</Link>)}
        <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--muted)]"><Clock size={13}/>{readingTime(story)}</span>
        {!featured && typeof story.activity?.total_likes === "number" && <span className="ml-auto inline-flex items-center gap-1.5 text-[12px] text-[var(--muted)]"><Heart size={14}/>{story.activity.total_likes}</span>}
        {featured && <Link href={`/blog/${encodeURIComponent(story.blog_id)}`} className="mt-2 inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--terracotta)]">Read story <ArrowUpRight size={15}/></Link>}
      </div>
    </div>
  </article>;
}
