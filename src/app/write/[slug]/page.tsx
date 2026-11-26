import { notFound, redirect } from "next/navigation";
import { auth } from "../../../../auth";
import EditorForm from "@/components/EditorForm";
import { connectDB } from "@/lib/db";
import { Blog } from "@/lib/models";
import type { Story } from "@/types/blog";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export default async function EditStoryPage({ params }: { params: Promise<{ slug: string }> }) { const session = await auth(); if (!session?.user?.id) redirect("/signin"); const { slug } = await params; try { await connectDB(); const story = await Blog.findOne({ blog_id: slug, author: session.user.id }).lean(); if (!story) notFound(); return <EditorForm story={JSON.parse(JSON.stringify(story)) as Story}/>; } catch { notFound(); } }
