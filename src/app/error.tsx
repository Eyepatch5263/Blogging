"use client";

import Link from "next/link";
import { ArrowRight, RefreshCw } from "runeicons-react";

export default function ApplicationError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="shell flex min-h-[65vh] items-center justify-center py-14">
    <section className="w-full max-w-[520px] border-y border-[var(--line)] py-9 text-center" role="alert">
      <div className="eyebrow">A small pause</div>
      <h1 className="serif mt-3 text-[clamp(32px,6vw,46px)] leading-tight">This page didn’t load.</h1>
      <p className="mx-auto mt-3 max-w-[420px] text-[15px] leading-7 text-[var(--text-secondary)]">Your stories and account data are untouched. Try again in a moment, or return to the journal.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => reset()} className="btn-primary"><RefreshCw size={15}/> Try again</button>
        <Link href="/" className="btn-outline">Back to Inkwell <ArrowRight size={15}/></Link>
      </div>
    </section>
  </main>;
}
