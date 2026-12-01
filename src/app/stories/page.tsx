import HomeFeed from "@/components/HomeFeed";
import { connectDB } from "@/lib/db";
import { Blog } from "@/lib/models";
import type { Story } from "@/types/blog";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function StoriesPage() {
  let latest: Story[] = [];
  let trending: Story[] = [];
  let failed = false;
  try {
    await connectDB();
    [latest, trending] = await Promise.all([
      Blog.find({ draft: false }).populate("author", "personal_info.name personal_info.username personal_info.profile_img").sort({ publishedAt: -1 }).select("blog_id title des banner tags activity publishedAt content").limit(6).lean() as unknown as Promise<Story[]>,
      Blog.find({ draft: false }).populate("author", "personal_info.name personal_info.username personal_info.profile_img").sort({ "activity.total_reads": -1, "activity.total_likes": -1, publishedAt: -1 }).select("blog_id title des banner tags activity publishedAt content").limit(5).lean() as unknown as Promise<Story[]>,
    ]);
  } catch { failed = true; }
  return <HomeFeed initialStories={JSON.parse(JSON.stringify(latest)) as Story[]} initialTrending={JSON.parse(JSON.stringify(trending)) as Story[]} initialError={failed} variant="explore"/>;
}
