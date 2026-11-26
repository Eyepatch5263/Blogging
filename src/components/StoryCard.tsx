import Link from "next/link";
import { ArrowUpRight, Clock, Heart } from "runeicons-react";
import type { Author, Story } from "@/types/blog";

function authorOf(story: Story): Author {
  const author = story.author as { personal_info?: Author } | Author | undefined;
  if (!author) return {};
  if ("personal_info" in author && author.personal_info) return author.personal_info;
  return author as Author;
}
function readingTime(story: Story) {
  const blocks = story.content?.blocks?.length ?? 0;
  return `${Math.max(3, Math.round(blocks / 3))} min read`;
}
export default function StoryCard({ story, featured = false }: { story: Story; featured?: boolean }) {
  const author = authorOf(story);
  const cover = story.banner || "/editorial-cover.png";
  return <article className={`story-card group ${featured ? "grid gap-7 sm:grid-cols-[1.18fr_.82fr] sm:items-center" : "grid gap-5 sm:grid-cols-[150px_1fr]"}`}>
    <Link href={`/blog/${encodeURIComponent(story.blog_id)}`} className={`story-cover rounded-[5px] ${featured ? "aspect-[1.38]" : "order-2 aspect-[1.38] sm:order-1"}`} aria-label={`Read ${story.title}`}><img src={cover} alt="" loading="lazy"/></Link>
    <div className={featured ? "py-1" : "order-1 min-w-0 sm:order-2"}>
      <div className="mb-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-[#7a837b]">
        {author.username && <Link href={`/user/${encodeURIComponent(author.username)}`} className="font-semibold text-[#465a4d] hover:underline">{author.name || author.username}</Link>}
        {story.publishedAt && <><span className="h-1 w-1 rounded-full bg-[#bcc3bb]"/><time dateTime={story.publishedAt}>{new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(story.publishedAt))}</time></>}
      </div>
      <Link href={`/blog/${encodeURIComponent(story.blog_id)}`} className="block"><h2 className={`serif font-medium leading-[1.1] tracking-[-.035em] group-hover:text-[var(--moss)] ${featured ? "text-[clamp(30px,4.2vw,50px)]" : "text-[24px]"}`}>{story.title}</h2></Link>
      {story.des && <p className={`mt-3 max-w-[58ch] text-[#69726a] ${featured ? "text-[15px] leading-7" : "line-clamp-2 text-[13px] leading-6"}`}>{story.des}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        {story.tags?.slice(0, 1).map((tag) => <Link key={tag} href={`/search/${encodeURIComponent(tag)}`} className="tag">{tag}</Link>)}
        <span className="inline-flex items-center gap-1.5 text-[11px] text-[#858c84]"><Clock size={13}/>{readingTime(story)}</span>
        {!featured && <span className="ml-auto inline-flex items-center gap-1.5 text-[11px] text-[#858c84]"><Heart size={14}/>{story.activity?.total_likes ?? 0}</span>}
        {featured && <Link href={`/blog/${encodeURIComponent(story.blog_id)}`} className="mt-2 inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--moss)]">Read story <ArrowUpRight size={15}/></Link>}
      </div>
    </div>
  </article>;
}
