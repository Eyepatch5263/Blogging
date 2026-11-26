import mongoose, { Schema, type Model } from "mongoose";

const profileSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, unique: true, index: true },
  password: { type: String, select: false },
  username: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  bio: { type: String, maxlength: 200, default: "" },
  profile_img: { type: String, default: "" },
}, { _id: false });

const userSchema = new Schema({
  personal_info: { type: profileSchema, required: true },
  social_links: { type: Schema.Types.Mixed, default: () => ({ youtube: "", instagram: "", facebook: "", twitter: "", github: "", linkedin: "" }) },
  account_info: { total_posts: { type: Number, default: 0 }, total_reads: { type: Number, default: 0 } },
  google_auth: { type: Boolean, default: false },
  blogs: [{ type: Schema.Types.ObjectId, ref: "blogs" }],
}, { timestamps: { createdAt: "joinedAt" }, collection: "users" });

const blogSchema = new Schema({
  blog_id: { type: String, required: true, unique: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 180 },
  banner: { type: String, default: "" },
  des: { type: String, maxlength: 200, default: "" },
  content: { type: Schema.Types.Mixed, default: () => ({ blocks: [] }) },
  tags: { type: [String], default: [] },
  author: { type: Schema.Types.ObjectId, required: true, ref: "users", index: true },
  activity: { total_likes: { type: Number, default: 0 }, total_comments: { type: Number, default: 0 }, total_reads: { type: Number, default: 0 }, total_parent_comments: { type: Number, default: 0 } },
  comments: [{ type: Schema.Types.ObjectId, ref: "comments" }],
  draft: { type: Boolean, default: false, index: true },
}, { timestamps: { createdAt: "publishedAt" }, collection: "blogs" });

const commentSchema = new Schema({
  blog_id: { type: Schema.Types.ObjectId, required: true, ref: "blogs", index: true },
  blog_author: { type: Schema.Types.ObjectId, required: true, ref: "users" },
  comment: { type: String, required: true, maxlength: 4000 },
  children: [{ type: Schema.Types.ObjectId, ref: "comments" }],
  commented_by: { type: Schema.Types.ObjectId, required: true, ref: "users" },
  isReply: { type: Boolean, default: false },
  parent: { type: Schema.Types.ObjectId, ref: "comments" },
}, { timestamps: { createdAt: "commentedAt" }, collection: "comments" });

const notificationSchema = new Schema({
  type: { type: String, enum: ["like", "comment", "reply"], required: true },
  blog: { type: Schema.Types.ObjectId, required: true, ref: "blogs" },
  notification_for: { type: Schema.Types.ObjectId, required: true, ref: "users", index: true },
  user: { type: Schema.Types.ObjectId, required: true, ref: "users" },
  comment: { type: Schema.Types.ObjectId, ref: "comments" },
  reply: { type: Schema.Types.ObjectId, ref: "comments" },
  replied_on_comment: { type: Schema.Types.ObjectId, ref: "comments" },
  seen: { type: Boolean, default: false },
}, { timestamps: true, collection: "notifications" });

// The schemas remain authoritative for validation; explicit Model<any> avoids overly strict
// inference across legacy Mixed fields and custom timestamp names in the application API.
export const User: Model<any> = (mongoose.models.users as Model<any> | undefined) ?? mongoose.model("users", userSchema, "users");
export const Blog: Model<any> = (mongoose.models.blogs as Model<any> | undefined) ?? mongoose.model("blogs", blogSchema, "blogs");
export const Comment: Model<any> = (mongoose.models.comments as Model<any> | undefined) ?? mongoose.model("comments", commentSchema, "comments");
export const Notification: Model<any> = (mongoose.models.notification as Model<any> | undefined) ?? mongoose.model("notification", notificationSchema, "notifications");
