import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { auth } from "../../../auth";
import DashboardPanel from "@/components/DashboardPanel";
import { connectDB } from "@/lib/db";
import { Blog } from "@/lib/models";
import type { Story } from "@/types/blog";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const metadata: Metadata = { title: "Your stories" };
export default async function DashboardPage() {
  const session = await auth(); if (!session?.user?.id) redirect("/signin");
  await connectDB();
  const stories = await Blog.find({ author: session.user.id }).sort({ publishedAt: -1 }).select("blog_id title des banner tags activity publishedAt draft").lean() as unknown as Story[];
  return <main className="shell min-h-[70vh] py-10"><div className="mb-9 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--line)] pb-7"><div><div className="eyebrow">A quiet place to work</div><h1 className="serif mt-2 text-[clamp(38px,6vw,58px)] leading-tight tracking-[-.05em]">Your desk.</h1></div><div className="flex gap-3"><Link href="/dashboard/notifications" className="btn-outline">Notifications</Link><Link href="/settings/profile" className="btn-outline">Account settings</Link></div></div><DashboardPanel stories={JSON.parse(JSON.stringify(stories)) as Story[]}/></main>;
}
