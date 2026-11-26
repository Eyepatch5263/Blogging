import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { auth } from "../../../../auth";
import SettingsForm from "@/components/SettingsForm";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const metadata: Metadata = { title: "Profile settings" };
export default async function ProfileSettingsPage() { const session = await auth(); if (!session?.user?.id) redirect("/signin"); await connectDB(); const user = await User.findById(session.user.id).select("personal_info.username personal_info.bio personal_info.profile_img social_links").lean(); if (!user) redirect("/signin"); return <main className="shell min-h-[70vh] py-10"><div className="eyebrow">Your account</div><h1 className="serif mt-2 text-[clamp(38px,6vw,56px)]">A little about you.</h1><p className="mb-8 mt-2 text-sm text-[var(--muted)]">Update the details readers see, or change your password.</p><SettingsForm username={user.personal_info.username} bio={user.personal_info.bio ?? ""} profileImg={user.personal_info.profile_img ?? ""} links={user.social_links ?? {}}/></main>; }
