import { redirect } from "next/navigation";
import { auth } from "../../../auth";
import EditorForm from "@/components/EditorForm";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export default async function WritePage() { const session = await auth(); if (!session?.user?.id) redirect("/signin"); return <EditorForm/>; }
