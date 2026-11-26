import type { Metadata } from "next";
import { notFound } from "next/navigation";
import StoryReader from "@/components/StoryReader";
import { connectDB } from "@/lib/db";
import { Blog, User } from "@/lib/models";
import { normalizeStoryContent } from "@/lib/sanitize-story";
import type { Story } from "@/types/blog";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  try { await connectDB(); const story = await Blog.findOne({ blog_id: slug, draft: false }).select("title des").lean(); if (story) return { title: story.title, description: story.des }; } catch { /* Database is configured at runtime. */ }
  return { title: "Story" };
}
export default async function BlogPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    await connectDB();
    const story = await Blog.findOne({ blog_id: slug }).populate("author", "personal_info.name personal_info.username personal_info.profile_img").select("blog_id title des banner content tags activity publishedAt draft author").lean();
    if (!story || story.draft) notFound();
    await Promise.all([Blog.updateOne({ _id: story._id }, { $inc: { "activity.total_reads": 1 } }), User.updateOne({ _id: story.author?._id ?? story.author }, { $inc: { "account_info.total_reads": 1 } })]);
    const related = Array.isArray(story.tags) && story.tags.length ? await Blog.find({ draft: false, blog_id: { $ne: story.blog_id }, tags: { $in: story.tags } }).populate("author", "personal_info.name personal_info.username personal_info.profile_img").sort({ publishedAt: -1 }).select("blog_id title des banner tags activity publishedAt content author").limit(3).lean() as Story[] : [];
    const safeStory = { ...story, content: normalizeStoryContent(story.content) };
    return <StoryReader story={JSON.parse(JSON.stringify(safeStory)) as Story & { _id: string }} relatedStories={JSON.parse(JSON.stringify(related)) as Story[]}/>;
  } catch { notFound(); }
}
