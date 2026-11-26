import Link from "next/link";
import { ArrowRight, BookBookmark, Pencil } from "runeicons-react";

export default function LandingPage() {
  return <main className="shell flex min-h-[calc(100svh-75px)] flex-col justify-center pb-14 pt-10">
    <div className="grid items-center gap-10 py-8 md:grid-cols-[1fr_.92fr] md:gap-16 md:py-12">
      <section className="relative z-10">
        <div className="eyebrow mb-6 inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[var(--moss)]"/> An independent journal</div>
        <h1 className="serif max-w-[670px] text-[clamp(48px,7.6vw,94px)] leading-[.94] tracking-[-.06em]">A little space<br/>for <span className="text-[var(--moss)]">good words.</span></h1>
        <p id="about" className="mt-6 max-w-[440px] text-[15px] leading-7 text-[#69736b]">Inkwell is a home for stories, essays and ideas shared by people who believe a thoughtful page is always worth turning.</p>
        <div className="mt-8 flex flex-wrap items-center gap-3"><Link href="/stories" className="btn-primary">Enter the journal <ArrowRight size={15}/></Link><Link href="/signup" className="btn-outline">Join Inkwell</Link></div>
        <div className="mt-12 flex items-center gap-3 text-[11px] text-[#828a81]"><span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#dfe3dc] text-[var(--moss)]"><Pencil size={15}/></span><span>Made for the page, and the pause between paragraphs.</span></div>
      </section>
      <section className="relative mx-auto w-full max-w-[520px] md:mx-0" aria-label="Inkwell journal cover">
        <div className="absolute -left-5 -top-5 h-28 w-28 rounded-full border border-[#dfe4dc]" aria-hidden="true"/><div className="absolute -bottom-5 -right-4 h-24 w-24 rounded-full bg-[#e9eee7]" aria-hidden="true"/>
        <div className="relative overflow-hidden rounded-[4px] border border-[#e0e3db] bg-[#e8ebe3] p-3 shadow-[0_24px_70px_-52px_rgba(33,48,38,.5)]">
          <div className="relative aspect-[1.12] overflow-hidden bg-[#dde4da]"><img src="/editorial-cover.png" alt="An illustrated cover from the Inkwell journal" className="h-full w-full object-cover"/><div className="absolute inset-0 bg-gradient-to-t from-[#203b2b]/30 via-transparent to-transparent"/><span className="absolute bottom-5 left-5 flex h-12 w-12 items-center justify-center rounded-full bg-[#f7f6f2]/90 text-[var(--moss)]"><BookBookmark size={22}/></span></div>
          <div className="flex items-center justify-between gap-4 px-2 pb-1 pt-4"><div><div className="eyebrow">Notes from the journal</div><p className="serif mt-1 text-[20px]">Make room for a point of view.</p></div><span className="text-[11px] text-[#879087]">01 / 01</span></div>
        </div>
      </section>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-5 text-[11px] text-[#848c83]"><span>Stories, essays and thoughtful observations.</span><Link href="/stories" className="inline-flex items-center gap-1.5 font-semibold text-[var(--moss)]">Browse the journal <ArrowRight size={13}/></Link></div>
  </main>;
}
