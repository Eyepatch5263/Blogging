export type Author = { _id?: string; name?: string; username?: string; profile_img?: string; bio?: string };
export type Story = {
  _id?: string; blog_id: string; title: string; des?: string; banner?: string; tags?: string[];
  content?: { blocks?: Array<Record<string, unknown>> }; publishedAt?: string; draft?: boolean;
  author?: { personal_info?: Author } | Author;
  activity?: { total_likes?: number; total_comments?: number; total_reads?: number; total_parent_comments?: number };
};
export type PagedStories = { blogs: Story[]; totalDocs?: number };
