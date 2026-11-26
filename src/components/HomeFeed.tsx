"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Pencil, Sparkles } from "runeicons-react";
import StoryCard from "@/components/StoryCard";
import { StoryListSkeleton } from "@/components/PageSkeleton";
import type { Story } from "@/types/blog";

const categories = ["anime", "music", "politics", "hollywood", "movies", "technology", "food", "travel", "games"];
export default function HomeFeed({ initialStories, initialTrending }: { initialStories: Story[]; initialTrending: Story[] }) {
  const [stories, setStories] = useState(initialStories);
  const [trending] = useState(initialTrending);
  const [active, setActive] = useState("all");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const requestId = useRef(0);
  const reduceMotion = useReducedMotion();

  const chooseCategory = async (value: string) => {
    setActive(value);
    setBusy(true);
    setError("");
    const request = ++requestId.current;
    try {
      const response = await fetch(value === "all" ? "/api/v1/latest-blog" : "/api/v1/search-blog", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(value === "all" ? { page: 1 } : { tag: value, page: 1 }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Stories could not be refreshed.");
      if (request === requestId.current) setStories(data.blogs ?? []);
    } catch {
      if (request === requestId.current) setError("We couldn’t refresh this selection. Please try again.");
    } finally {
      if (request === requestId.current) setBusy(false);
    }
  };
  const lead = stories[0];
  const remaining = lead ? stories.slice(1) : [];
  return <main className="shell pb-16 sm:pb-20">
    <section className="grid items-end gap-7 border-b border-[var(--line)] py-10 md:grid-cols-[1.3fr_.7fr] md:py-16">
      <div>
        <div className="eyebrow mb-5 inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[var(--terracotta)]"/> A journal for curious minds</div>
        <h1 className="serif max-w-[780px] text-[clamp(44px,7vw,82px)] leading-[.99] tracking-[-.055em]">Stories worth<br className="hidden sm:block"/> your <span className="text-[var(--terracotta)]">time.</span></h1>
        <p className="mt-5 max-w-[520px] text-[15px] leading-7 text-[var(--text-secondary)]">Ideas, observations and useful perspectives from people who care about what they put into the world.</p>
      </div>
      <div className="flex items-center gap-4 md:justify-end">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface-muted)] text-[var(--terracotta)]"><Pencil size={21}/></div>
        <div className="max-w-[210px]"><p className="serif text-[19px] leading-6">A little room to think.</p><p className="mt-1 text-[12px] text-[var(--muted)]">Made for reading, made by readers.</p></div>
      </div>
    </section>
    <section id="topics" className="border-b border-[var(--line)] py-5">
      <div className="mb-3 flex items-center gap-2"><span className="eyebrow">Browse by interest</span><span className="text-[var(--text-tertiary)]"><ArrowRight size={13}/></span></div>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2 [scrollbar-width:thin]" role="tablist" aria-label="Story categories">
        {["all", ...categories].map((category) => <button key={category} type="button" onClick={() => { if (category !== active) void chooseCategory(category); }} role="tab" aria-selected={active === category} className={`relative shrink-0 rounded-full px-3.5 py-2.5 text-[12px] capitalize transition-colors ${active === category ? "font-semibold text-[var(--terracotta)]" : "text-[var(--muted)] hover:bg-[var(--surface-muted)]"}`}>
          {active === category && <motion.span layoutId="active-category" className="absolute inset-0 -z-0 rounded-full bg-[var(--terracotta-soft)]" transition={{ duration: reduceMotion ? 0 : .2 }}/>}<span className="relative z-10">{category === "all" ? "Everything" : category}</span>
        </button>)}
      </div>
    </section>
    <div className="grid gap-12 pt-9 lg:grid-cols-[minmax(0,1fr)_290px] lg:gap-[76px]">
      <section aria-labelledby="latest-title" aria-busy={busy}>
        <div className="mb-7 flex items-end justify-between gap-4"><div><div className="eyebrow mb-2">The latest</div><h2 id="latest-title" className="serif text-[29px] leading-tight sm:text-[31px]">Fresh from the page</h2></div><span className="hidden text-[11px] text-[var(--text-tertiary)] sm:block">Thoughtful reads, updated daily</span></div>
        {error && <p role="alert" className="mb-5 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] px-4 py-3 text-[12px] text-[var(--danger)]">{error}</p>}
        <AnimatePresence mode="wait" initial={false}>
          {busy ? <motion.div key="loading" initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduceMotion ? undefined : { opacity: 0 }} transition={{ duration: reduceMotion ? 0 : .18 }}><StoryListSkeleton featured/></motion.div>
            : lead ? <motion.div key={`stories-${active}`} initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -4 }} transition={{ duration: reduceMotion ? 0 : .22 }}>
              <StoryCard story={lead} featured/>
              {remaining.length > 0 && <div className="mt-9 grid gap-7 border-t border-[var(--line)] pt-7">{remaining.map((story) => <StoryCard key={story.blog_id} story={story}/>)}</div>}
            </motion.div>
            : <motion.div key={`empty-${active}`} initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} className="rounded-[6px] border border-dashed border-[var(--border-strong)] px-6 py-12 text-center sm:px-12"><div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--terracotta-soft)] text-[var(--terracotta)]"><Sparkles size={19}/></div><h3 className="serif text-[25px]">The next good read is yours.</h3><p className="mx-auto mt-2 max-w-[390px] text-[13px] leading-6 text-[var(--text-secondary)]">There are no published stories here yet. Start a draft, or check back once writers share their first pieces.</p><Link href="/write" className="btn-primary mt-5">Write the first story <ArrowRight size={15}/></Link></motion.div>}
        </AnimatePresence>
      </section>
      <aside className="grid content-start gap-9 sm:grid-cols-2 lg:grid-cols-1">
        <section><div className="mb-4 flex items-center gap-2 text-[var(--terracotta)]"><ArrowUpRight size={17}/><h2 className="serif text-[23px] text-[var(--ink)]">Readers are into</h2></div>
          {trending.length ? <div className="divide-y divide-[var(--line)]">{trending.slice(0, 5).map((story, index) => <Link key={story.blog_id} href={`/blog/${encodeURIComponent(story.blog_id)}`} className="group flex gap-3 py-4 first:pt-1"><span className="serif text-[23px] text-[var(--text-tertiary)]">0{index + 1}</span><div className="min-w-0"><h3 className="serif break-words text-[17px] leading-5 transition-colors group-hover:text-[var(--terracotta)]">{story.title}</h3><p className="mt-1.5 text-[11px] text-[var(--muted)]">{story.activity?.total_reads ?? 0} reads</p></div></Link>)}</div> : <p className="border-t border-[var(--line)] py-4 text-[12px] leading-6 text-[var(--muted)]">Popular stories will find their way here as readers settle in.</p>}
        </section>
        <section className="rounded-[6px] border border-[var(--line)] bg-[var(--terracotta-soft)] p-5 sm:p-6"><div className="eyebrow mb-3">Write something</div><h3 className="serif text-[24px] leading-[1.1]">Your point of view belongs here.</h3><p className="mt-3 text-[12px] leading-6 text-[var(--text-secondary)]">Draft an idea, share a story, or collect your notes for later.</p><Link href="/write" className="mt-4 inline-flex items-center gap-2 text-[12px] font-semibold text-[var(--terracotta)]">Open the editor <ArrowUpRight size={15}/></Link></section>
      </aside>
    </div>
    <footer className="mt-16 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] py-6 text-[11px] text-[var(--muted)]"><span>© {new Date().getFullYear()} Inkwell. A little room to think.</span><div className="flex gap-4"><Link href="/dashboard">Your stories</Link><Link href="/signup">Join the community</Link></div></footer>
  </main>;
}
