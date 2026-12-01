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

function publicationDate(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

export default function StoryCard({ story, featured = false }: { story: Story; featured?: boolean }) {
  const author = authorOf(story);
  const href = `/blog/${encodeURIComponent(story.blog_id)}`;
  const tag = story.tags?.[0];
  const date = publicationDate(story.publishedAt);

  return <article className={`story-card ${featured ? "story-card--feature" : "story-card--standard"}`}>
    <Link href={href} className="story-card__cover" aria-label={`Read ${story.title}`}>
      {story.banner ? <img src={story.banner} alt="" loading="lazy"/> : <span className="story-cover-placeholder" aria-hidden="true"><span className="story-cover-placeholder__wordmark">Inkwell</span><span className="story-cover-placeholder__rule"/><span className="story-cover-placeholder__note">A little room to think.</span></span>}
    </Link>
    <div className="story-card__copy">
      <div className="story-card__overline">
        {tag ? <Link href={`/search/${encodeURIComponent(tag)}`} className="story-card__category">{tag}</Link> : <span className="story-card__category">From the journal</span>}
        {featured && <span className="story-card__feature-label">Cover story</span>}
      </div>
      <Link href={href} className="story-card__title-link"><h2 className="serif story-card__title">{story.title}</h2></Link>
      {story.des && <p className="story-card__excerpt">{story.des}</p>}
      <div className="story-card__details">
        <div className="story-card__byline">
          {author.username ? <Link href={`/user/${encodeURIComponent(author.username)}`} className="story-card__author">{author.name || author.username}</Link> : author.name ? <span className="story-card__author">{author.name}</span> : null}
          {date && <time dateTime={story.publishedAt} className="story-card__date">{date}</time>}
          <span className="story-card__reading"><Clock size={13}/>{readingTime(story)}</span>
          {!featured && typeof story.activity?.total_likes === "number" && <span className="story-card__likes"><Heart size={13}/>{story.activity.total_likes}</span>}
        </div>
        {featured && <Link href={href} className="story-card__continue">Read the story <ArrowUpRight size={15}/></Link>}
      </div>
    </div>
  </article>;
}
