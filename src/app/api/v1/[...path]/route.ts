import { randomBytes } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { Types } from "mongoose";
import { z } from "zod";
import { auth } from "@/lib/auth-server";
import { connectDB } from "@/lib/db";
import { Blog, Comment, Notification, User } from "@/lib/models";
import { hashPassword, verifyPassword } from "@/lib/password";
import { sanitizeStoryContent } from "@/lib/sanitize-story";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Data = Record<string, any>;
const response = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const emailSchema = z.string().trim().email().max(254);
const safePage = (value: unknown, max = 10000) => Math.min(max, Math.max(1, Number(value) || 1));
const safeRegex = (value: string) => new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").slice(0, 80), "i");
const slug = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 72) || "story";
const authorSelect = "personal_info.name personal_info.username personal_info.profile_img personal_info.bio";

async function currentUser() {
  const session = await auth();
  if (!session?.user?.id) return null;
  await connectDB();
  return User.findById(session.user.id);
}
async function requireUser() {
  const user = await currentUser();
  if (!user) throw Object.assign(new Error("Sign in to continue"), { status: 401 });
  return user;
}
function fail(error: unknown) {
  const status = Number((error as { status?: number })?.status) || 500;
  const message = status === 500 ? "Something went wrong. Please try again." : (error as Error).message;
  if (status === 500) {
    const cause = error instanceof Error ? error : new Error("Unknown internal error");
    console.error("[api] Request failed", { name: cause.name, message: cause.message });
  }
  return response({ error: message }, status);
}
async function uploadCloudinaryImage(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024) {
    throw Object.assign(new Error("Choose a JPEG, PNG or WebP image under 10 MB"), { status: 400 });
  }
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw Object.assign(new Error("Image uploads are not configured yet"), { status: 503 });
  }
  cloudinary.config({ cloud_name: CLOUDINARY_CLOUD_NAME, api_key: CLOUDINARY_API_KEY, api_secret: CLOUDINARY_API_SECRET, secure: true });
  const buffer = Buffer.from(await file.arrayBuffer());
  const upload = await new Promise<{ secure_url: string }>((resolve, reject) => cloudinary.uploader.upload_stream(
    { folder: "inkwell/stories", resource_type: "image", format: "webp" },
    (error, result) => error || !result ? reject(error ?? new Error("Upload failed")) : resolve(result),
  ).end(buffer));
  return upload.secure_url;
}
function createCoverUploadSignature() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw Object.assign(new Error("Image uploads are not configured yet"), { status: 503 });
  }
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = "inkwell/covers";
  const publicId = randomBytes(16).toString("hex");
  const format = "webp";
  const signature = cloudinary.utils.api_sign_request({ timestamp, folder, public_id: publicId, format }, CLOUDINARY_API_SECRET);
  return { cloudName: CLOUDINARY_CLOUD_NAME, apiKey: CLOUDINARY_API_KEY, timestamp, folder, publicId, format, signature };
}
async function uniqueUsername(email: string) {
  const base = email.split("@")[0]!.replace(/[^a-z0-9_]/gi, "").slice(0, 20).toLowerCase() || "writer";
  let candidate = base;
  for (let i = 1; await User.exists({ "personal_info.username": candidate }); i += 1) candidate = `${base}${i}`;
  return candidate;
}
async function parseBody(request: Request): Promise<Data> {
  return await request.json().catch(() => ({})) as Data;
}
function sanitizeBlogPayload(blog: Data): Data {
  return { ...blog, content: sanitizeStoryContent(blog.content) };
}

async function handle(method: string, path: string, request: Request) {
  await connectDB();
  if (method === "POST" && path === "auth/signup") {
    const input = await parseBody(request);
    const parsed = z.object({ name: z.string().trim().min(3).max(80), email: emailSchema, password: z.string().min(10).max(72) }).safeParse(input);
    if (!parsed.success) return response({ error: parsed.error.issues[0]?.message ?? "Check your details" }, 400);
    const { name, password } = parsed.data;
    const email = parsed.data.email.toLowerCase();
    if (await User.exists({ "personal_info.email": email })) return response({ error: "An account with this email already exists" }, 409);
    try {
      const user = await User.create({ personal_info: { name, email, username: await uniqueUsername(email), password: await hashPassword(password) } });
      return response({ id: user.id, username: user.personal_info.username }, 201);
    } catch (error) { if ((error as { code?: number }).code === 11000) return response({ error: "An account with this email already exists" }, 409); throw error; }
  }
  if (method === "POST" && path === "auth/change-password") {
    const user = await requireUser();
    const input = await parseBody(request);
    const parsed = z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(10).max(72) }).safeParse(input);
    if (!parsed.success) return response({ error: parsed.error.issues[0]?.message ?? "Check your password" }, 400);
    const withPassword = await User.findById(user.id).select("+personal_info.password");
    if (!withPassword?.personal_info.password || !await verifyPassword(parsed.data.currentPassword, withPassword.personal_info.password)) return response({ error: "Current password is incorrect" }, 403);
    withPassword.personal_info.password = await hashPassword(parsed.data.newPassword);
    await withPassword.save();
    return response({ message: "Password changed" });
  }

  if (method === "GET" && path === "trending-blog") {
    const blogs = await Blog.find({ draft: false }).populate("author", authorSelect).sort({ "activity.total_reads": -1, "activity.total_likes": -1, publishedAt: -1 }).select("blog_id title publishedAt banner activity tags des content").limit(5).lean();
    return response({ blogs: blogs.map(sanitizeBlogPayload) });
  }
  if (method === "GET" && path === "new-notification") {
    const user = await requireUser();
    return response({ new_notification: Boolean(await Notification.exists({ notification_for: user._id, seen: false, user: { $ne: user._id } })) });
  }

  const input = method === "POST" ? await parseBody(request) : {};
  if (method === "POST" && path === "latest-blog") {
    const page = safePage(input.page);
    const blogs = await Blog.find({ draft: false }).populate("author", authorSelect).sort({ publishedAt: -1 }).select("blog_id title des banner activity tags publishedAt content").skip((page - 1) * 5).limit(5).lean();
    return response({ blogs: blogs.map(sanitizeBlogPayload) });
  }
  if (method === "POST" && path === "search-blog") {
    const page = safePage(input.page);
    const criteria: Data = { draft: false };
    if (typeof input.tag === "string" && input.tag.trim()) criteria.tags = input.tag.trim().toLowerCase().slice(0, 40);
    else if (typeof input.query === "string" && input.query.trim()) criteria.title = safeRegex(input.query.trim());
    else if (typeof input.author === "string" && Types.ObjectId.isValid(input.author)) criteria.author = input.author;
    else if (input.author) return response({ blogs: [] });
    if (input.eliminate_blog) criteria.blog_id = { $ne: String(input.eliminate_blog).slice(0, 120) };
    const limit = Math.min(12, Math.max(1, Number(input.limit) || 5));
    const blogs = await Blog.find(criteria).populate("author", authorSelect).sort(input.sort === "popular" ? { "activity.total_reads": -1, "activity.total_likes": -1, publishedAt: -1 } : { publishedAt: -1 }).select("blog_id title des banner activity tags publishedAt content").skip((page - 1) * limit).limit(limit).lean();
    return response({ blogs: blogs.map(sanitizeBlogPayload) });
  }
  if (method === "POST" && (path === "all-latest-blog-count" || path === "search-blog-count")) {
    const criteria: Data = { draft: false };
    if (typeof input.tag === "string" && input.tag.trim()) criteria.tags = input.tag.trim().toLowerCase().slice(0, 40);
    else if (typeof input.query === "string" && input.query.trim()) criteria.title = safeRegex(input.query.trim());
    else if (typeof input.author === "string" && Types.ObjectId.isValid(input.author)) criteria.author = input.author;
    return response({ totalDocs: await Blog.countDocuments(criteria) });
  }
  if (method === "POST" && path === "get-blog") {
    const id = String(input.blog_id ?? "").slice(0, 120);
    const blog = await Blog.findOne({ blog_id: id }).populate("author", authorSelect).select("title des content activity banner publishedAt blog_id tags author draft");
    if (!blog) return response({ error: "Story not found" }, 404);
    if (blog.draft) {
      const user = await requireUser();
      if (String(blog.author?._id ?? blog.author) !== String(user.id)) return response({ error: "Story not found" }, 404);
    } else if (input.mode !== "edit") {
      await Blog.updateOne({ _id: blog._id }, { $inc: { "activity.total_reads": 1 } });
      await User.updateOne({ _id: (blog.author as any)?._id }, { $inc: { "account_info.total_reads": 1 } });
    }
    return response({ blog: sanitizeBlogPayload(blog.toObject()) });
  }
  if (method === "POST" && path === "search-user") {
    const query = typeof input.query === "string" ? input.query.trim() : "";
    if (query.length < 2) return response({ users: [] });
    const users = await User.find({ "personal_info.username": safeRegex(query) }).limit(20).select("personal_info.name personal_info.username personal_info.profile_img -_id").lean();
    return response({ users });
  }
  if (method === "POST" && path === "get-profile") {
    const username = String(input.username ?? "").trim().slice(0, 40);
    const exactUsername = new RegExp(`^${safeRegex(username).source}$`, "i");
    const user = await User.findOne({ "personal_info.username": exactUsername }).select("-personal_info.password -personal_info.email -google_auth -updatedAt -blogs").lean();
    return user ? response(user) : response({ error: "Writer not found" }, 404);
  }
  if (method === "POST" && path === "create-blog") {
    const user = await requireUser();
    const parsed = z.object({ title: z.string().trim().min(1).max(180).refine((title) => !/[\r\n]/.test(title), "Title must be a single line"), banner: z.string().url().max(2000).or(z.literal("")), content: z.unknown(), tags: z.array(z.string().trim().min(1).max(40)).max(10), des: z.string().max(200), draft: z.boolean().optional(), id: z.string().max(120).optional() }).safeParse(input);
    if (!parsed.success) return response({ error: parsed.error.issues[0]?.message ?? "Check your story details" }, 400);
    const data = parsed.data;
    if (!data.draft && (!data.des.trim() || !Array.isArray((data.content as any)?.blocks) || !(data.content as any).blocks.length || !data.tags.length)) return response({ error: "Add a description, story content and at least one topic before publishing." }, 400);
    const tags = [...new Set(data.tags.map((tag) => tag.toLowerCase()))];
    if (data.id) {
      const blog = await Blog.findOne({ blog_id: data.id, author: user._id });
      if (!blog) return response({ error: "Story not found" }, 404);
      const wasDraft = blog.draft;
      blog.set({ title: data.title, banner: data.banner, content: data.content, tags, des: data.des, draft: Boolean(data.draft) });
      await blog.save();
      if (wasDraft && !blog.draft) await User.updateOne({ _id: user._id }, { $inc: { "account_info.total_posts": 1 } });
      return response({ id: blog.blog_id });
    }
    const blogId = `${slug(data.title)}-${randomBytes(4).toString("hex")}`;
    const blog = await Blog.create({ author: user._id, blog_id: blogId, title: data.title, banner: data.banner, content: data.content, tags, des: data.des, draft: Boolean(data.draft) });
    await User.updateOne({ _id: user._id }, { $push: { blogs: blog._id }, ...(blog.draft ? {} : { $inc: { "account_info.total_posts": 1 } }) });
    return response({ id: blog.blog_id }, 201);
  }
  if (method === "POST" && path === "delete-blog") {
    const user = await requireUser();
    const id = String(input.blog_id ?? "");
    const blog = await Blog.findOneAndDelete({ blog_id: id, author: user._id });
    if (!blog) return response({ error: "Story not found" }, 404);
    await Promise.all([Comment.deleteMany({ blog_id: blog._id }), Notification.deleteMany({ blog: blog._id }), User.updateOne({ _id: user._id }, { $pull: { blogs: blog._id }, ...(!blog.draft ? { $inc: { "account_info.total_posts": -1 } } : {}) })]);
    return response({ status: "done" });
  }
  if (method === "POST" && path === "user-written-blogs") {
    const user = await requireUser();
    const page = safePage(input.page);
    const criteria: Data = { author: user._id, draft: Boolean(input.draft) };
    if (typeof input.query === "string" && input.query.trim()) criteria.title = safeRegex(input.query.trim());
    const blogs = await Blog.find(criteria).sort({ publishedAt: -1 }).select("title banner publishedAt blog_id activity des draft tags").skip((page - 1) * 5).limit(5).lean();
    return response({ blogs });
  }
  if (method === "POST" && path === "user-blog-count") {
    const user = await requireUser();
    const criteria: Data = { author: user._id, draft: Boolean(input.draft) };
    if (typeof input.query === "string" && input.query.trim()) criteria.title = safeRegex(input.query.trim());
    return response({ totalDocs: await Blog.countDocuments(criteria) });
  }
  if (method === "POST" && path === "update-profile") {
    const user = await requireUser();
    const parsed = z.object({ username: z.string().trim().min(3).max(30).regex(/^[a-z0-9_]+$/i), bio: z.string().max(200), social_links: z.record(z.string(), z.string().max(300)).optional() }).safeParse(input);
    if (!parsed.success) return response({ error: parsed.error.issues[0]?.message ?? "Check your profile details" }, 400);
    const links = parsed.data.social_links ?? {};
    for (const url of Object.values(links)) if (url) { try { const parsedUrl = new URL(url); if (parsedUrl.protocol !== "https:") return response({ error: "Social links must use HTTPS" }, 400); } catch { return response({ error: "Enter valid social profile links" }, 400); } }
    try {
      await User.updateOne({ _id: user._id }, { $set: { "personal_info.username": parsed.data.username.toLowerCase(), "personal_info.bio": parsed.data.bio, social_links: links } }, { runValidators: true });
      return response({ username: parsed.data.username.toLowerCase() });
    } catch (error) { if ((error as { code?: number }).code === 11000) return response({ error: "That username is already taken" }, 409); throw error; }
  }
  if (method === "POST" && path === "update-profile-img") {
    const user = await requireUser();
    const parsed = z.object({ url: z.string().max(2000).url().or(z.literal("")) }).safeParse(input);
    if (!parsed.success) return response({ error: "Enter a valid profile image URL" }, 400);
    await User.updateOne({ _id: user._id }, { $set: { "personal_info.profile_img": parsed.data.url } });
    return response({ profile_img: parsed.data.url });
  }
  if (method === "POST" && path === "like-blog") {
    const user = await requireUser();
    const blog = await Blog.findOne({ _id: String(input._id ?? ""), draft: false });
    if (!blog) return response({ error: "Story not found" }, 404);
    const existing = await Notification.findOne({ user: user._id, blog: blog._id, type: "like" });
    if (existing) { await existing.deleteOne(); await Blog.updateOne({ _id: blog._id, "activity.total_likes": { $gt: 0 } }, { $inc: { "activity.total_likes": -1 } }); return response({ liked_by_user: false }); }
    await Notification.create({ type: "like", blog: blog._id, notification_for: blog.author, user: user._id });
    await Blog.updateOne({ _id: blog._id }, { $inc: { "activity.total_likes": 1 } });
    return response({ liked_by_user: true });
  }
  if (method === "POST" && path === "isLiked-by-user") {
    const user = await requireUser();
    const id = String(input.id3 ?? "");
    const blog = await Blog.findOne({ blog_id: id }).select("_id");
    if (!blog) return response({ result: [] });
    const result = await Notification.find({ user: user._id, type: "like", blog: blog._id }).select("_id").lean();
    return response({ result });
  }
  if (method === "POST" && path === "add-comment") {
    const user = await requireUser();
    const parsed = z.object({ _id: z.string(), comment: z.string().trim().min(1).max(4000), blog_author: z.string().optional(), replying_to: z.string().optional() }).safeParse(input);
    if (!parsed.success || !Types.ObjectId.isValid(parsed.data?._id ?? "")) return response({ error: "Write a comment before submitting" }, 400);
    const blog = await Blog.findOne({ _id: parsed.data._id, draft: false });
    if (!blog) return response({ error: "Story not found" }, 404);
    const parent = parsed.data.replying_to ? await Comment.findOne({ _id: parsed.data.replying_to, blog_id: blog._id }) : null;
    if (parsed.data.replying_to && !parent) return response({ error: "Comment thread not found" }, 404);
    const comment = await Comment.create({ blog_id: blog._id, blog_author: blog.author, comment: parsed.data.comment, commented_by: user._id, isReply: Boolean(parent), ...(parent ? { parent: parent._id } : {}) });
    await Blog.updateOne({ _id: blog._id }, { $push: { comments: comment._id }, $inc: { "activity.total_comments": 1, "activity.total_parent_comments": parent ? 0 : 1 } });
    if (parent) await Comment.updateOne({ _id: parent._id }, { $push: { children: comment._id } });
    const notifyFor = parent ? (await Comment.findById(parent._id).select("commented_by"))?.commented_by : blog.author;
    if (String(notifyFor) !== String(user._id)) await Notification.create({ type: parent ? "reply" : "comment", blog: blog._id, notification_for: notifyFor, user: user._id, comment: comment._id, ...(parent ? { replied_on_comment: parent._id } : {}) });
    return response({ _id: comment.id, comment: comment.comment, commentedAt: comment.get("commentedAt"), children: [], user_id: user.id }, 201);
  }
  if (method === "POST" && path === "get-comment") {
    const blogId = String(input.blog_id ?? "");
    if (!Types.ObjectId.isValid(blogId) || !await Blog.exists({ _id: blogId, draft: false })) return response([]);
    const page = Math.max(0, Number(input.skip) || 0);
    const comments = await Comment.find({ blog_id: blogId, isReply: false }).populate("commented_by", authorSelect).sort({ commentedAt: -1 }).skip(page).limit(5).lean();
    return response(comments);
  }
  if (method === "POST" && path === "get-replies") {
    const commentId = String(input._id ?? "");
    if (!Types.ObjectId.isValid(commentId)) return response({ replies: [] });
    const page = Math.max(0, Number(input.skip) || 0);
    const parent = await Comment.findById(commentId).populate({ path: "children", populate: { path: "commented_by", select: authorSelect }, options: { sort: { commentedAt: -1 }, skip: page, limit: 5 } }).select("children blog_id").lean();
    if (!parent || !await Blog.exists({ _id: parent.blog_id, draft: false })) return response({ replies: [] });
    return response({ replies: parent?.children ?? [] });
  }
  if (method === "POST" && path === "delete-comment") {
    const user = await requireUser();
    const comment = await Comment.findById(input._id);
    if (!comment) return response({ error: "Comment not found" }, 404);
    const blog = await Blog.findById(comment.blog_id).select("author");
    if (String(comment.commented_by) !== String(user._id) && String(blog?.author) !== String(user._id)) return response({ error: "You cannot remove this comment" }, 403);
    const ids: Types.ObjectId[] = [];
    const collect = async (id: Types.ObjectId) => { const item = await Comment.findById(id).select("children"); if (!item) return; ids.push(item._id); for (const child of item.children as Types.ObjectId[]) await collect(child); };
    await collect(comment._id);
    await Promise.all([Comment.deleteMany({ _id: { $in: ids } }), Notification.deleteMany({ $or: [{ comment: { $in: ids } }, { reply: { $in: ids } }] }), Blog.updateOne({ _id: comment.blog_id }, { $pull: { comments: { $in: ids } }, $inc: { "activity.total_comments": -ids.length, ...(comment.parent ? {} : { "activity.total_parent_comments": -1 }) } }), comment.parent ? Comment.updateOne({ _id: comment.parent }, { $pull: { children: comment._id } }) : Promise.resolve()]);
    return response({ status: "done", deletedCount: ids.length });
  }
  if (method === "POST" && (path === "notifications" || path === "all-notificationCount")) {
    const user = await requireUser();
    const filter = input.filter === "all" || input.filter === "comment" || input.filter === "reply" || input.filter === "like" ? input.filter : "all";
    const criteria: Data = { notification_for: user._id, user: { $ne: user._id } };
    if (filter !== "all") criteria.type = filter;
    if (path === "all-notificationCount") return response({ totalDocs: await Notification.countDocuments(criteria) });
    const page = safePage(input.page);
    const notifications = await Notification.find(criteria).populate("user", authorSelect).populate("blog", "title blog_id banner").populate("comment", "comment commentedAt").populate("reply", "comment commentedAt").sort({ createdAt: -1 }).skip((page - 1) * 10).limit(10).lean();
    await Notification.updateMany({ notification_for: user._id, seen: false }, { $set: { seen: true } });
    return response({ notifications });
  }
  if (method === "POST" && path === "editor") {
    const user = await requireUser();
    void user;
    const form = await request.formData();
    const file = form.get("image");
    if (!(file instanceof File)) return response({ error: "Choose a JPEG, PNG or WebP image under 10 MB" }, 400);
    const url = await uploadCloudinaryImage(file);
    return response({ success: 1, file: { url } }, 201);
  }
  if (method === "POST" && path === "cover-image-signature") {
    const user = await requireUser();
    void user;
    return response(createCoverUploadSignature());
  }
  return response({ error: "API route not found" }, 404);
}

async function dispatch(method: string, request: Request, context: { params: Promise<{ path: string[] }> }) {
  try {
    if (method === "POST") {
      const origin = request.headers.get("origin");
      if (origin) {
        const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
        const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
        const expected = forwardedHost && forwardedProto ? `${forwardedProto}://${forwardedHost}` : new URL(request.url).origin;
        if (new URL(origin).origin !== expected) return response({ error: "Request origin is not allowed" }, 403);
      }
    }
    const { path } = await context.params;
    return await handle(method, path.join("/"), request);
  } catch (error) { return fail(error); }
}
export const GET = (request: Request, context: { params: Promise<{ path: string[] }> }) => dispatch("GET", request, context);
export const POST = (request: Request, context: { params: Promise<{ path: string[] }> }) => dispatch("POST", request, context);
