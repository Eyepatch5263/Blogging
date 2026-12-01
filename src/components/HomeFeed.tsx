"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Pencil, Sparkles } from "runeicons-react";
import StoryCard from "@/components/StoryCard";
import { StoryListSkeleton } from "@/components/PageSkeleton";
import type { Story } from "@/types/blog";
import { storyTopics } from "@/lib/topics";

export default function HomeFeed({ initialStories, initialTrending, initialError = false }: { initialStories: Story[]; initialTrending: Story[]; initialError?: boolean }) {
  const [stories, setStories] = useState(initialStories);
  const [trending] = useState(initialTrending);
  const [active, setActive] = useState("all");
  const [sortMode, setSortMode] = useState<"latest" | "popular">("latest");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError ? "We couldn’t load stories just now." : "");
  const requestId = useRef(0);
  const appliedSelection = useRef<{ category: string; mode: "latest" | "popular" }>({ category: "all", mode: "latest" });
  const reduceMotion = useReducedMotion();

  const loadStories = async (category: string, mode: "latest" | "popular") => {
    setBusy(true);
    setError("");
    const request = ++requestId.current;
    try {
      const response = mode === "popular" && category === "all"
        ? await fetch("/api/v1/trending-blog")
        : await fetch(category === "all" ? "/api/v1/latest-blog" : "/api/v1/search-blog", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify(category === "all" ? { page: 1 } : { tag: category, page: 1, sort: mode }),
        });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Stories could not be refreshed.");
      if (request === requestId.current) {
        setStories(data.blogs ?? []);
        appliedSelection.current = { category, mode };
      }
    } catch {
      if (request === requestId.current) {
        setActive(appliedSelection.current.category);
        setSortMode(appliedSelection.current.mode);
        setError("We couldn’t load this selection. Your previous stories are still here; please retry.");
      }
    } finally {
      if (request === requestId.current) setBusy(false);
    }
  };

  const chooseCategory = (value: string) => {
    setActive(value);
    void loadStories(value, sortMode);
  };

  const lead = stories[0];
  const remaining = lead ? stories.slice(1) : [];
  const changeSort = (mode: "latest" | "popular") => {
    setSortMode(mode);
    void loadStories(active, mode);
  };
  return <main className="shell pb-16 sm:pb-20">
    <section className="grid items-end gap-4 border-b border-[var(--line)] py-6 sm:gap-7 sm:py-10 md:grid-cols-[1.35fr_.65fr] md:py-14">
      <div>
        <div className="eyebrow mb-3 inline-flex items-center gap-2 sm:mb-4"><span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--terracotta)]"/> Independent stories for curious minds</div>
        <h1 className="serif max-w-[780px] text-[clamp(36px,7.2vw,82px)] leading-[.98] tracking-[-.055em]">Stories worth<br className="hidden sm:block"/> your <span className="text-[var(--terracotta)]">time.</span></h1>
        <p className="mt-3 max-w-[580px] text-[15px] leading-6 text-[var(--text-secondary)] sm:mt-5 sm:text-[16px] sm:leading-7">Ideas that stay with you. Perspectives that make you think. Stories written by people who have something to say.</p>
        <div className="mt-4 flex flex-wrap gap-2 sm:mt-6 sm:gap-3">
          <Link href="/stories" className="btn-primary">Explore Stories <ArrowRight size={15}/></Link>
          <Link href="/write" className="btn-outline">Start Writing <Pencil size={15}/></Link>
        </div>
      </div>
      <div className="hidden items-center gap-4 border-t border-[var(--line)] pt-5 md:flex md:justify-end md:border-0 md:pt-0">
        <div aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--terracotta)]"><Pencil size={20}/></div>
        <div className="max-w-[220px]"><p className="serif text-[20px] leading-6">A little room to think.</p><p className="mt-1 text-[13px] leading-5 text-[var(--muted)]">A publication shaped by the people who read and write here.</p></div>
      </div>
    </section>

    <section id="topics" className="border-b border-[var(--line)] py-3 sm:py-5">
      <div className="mb-2 flex items-center gap-2 sm:mb-3"><span className="eyebrow">Browse by interest</span><span aria-hidden="true" className="text-[var(--text-tertiary)]"><ArrowRight size={13}/></span></div>
      <div className="topic-scroll -mx-1 flex gap-2 overflow-x-auto px-1 pb-2" role="group" aria-label="Filter stories by topic">
        {[{ label: "Everything", tag: "all" }, ...storyTopics].map(({ label, tag }) => <button key={tag} type="button" onClick={() => { if (tag !== active) chooseCategory(tag); }} aria-pressed={active === tag} className={`relative min-h-11 shrink-0 rounded-full px-3.5 py-2 text-[12px] transition-colors ${active === tag ? "font-semibold text-[var(--terracotta)]" : "text-[var(--muted)] hover:bg-[var(--surface-muted)]"}`}>
          {active === tag && <motion.span layoutId="active-category" className="absolute inset-0 -z-0 rounded-full bg-[var(--terracotta-soft)]" transition={{ duration: reduceMotion ? 0 : .2 }}/>}<span className="relative z-10">{label}</span>
        </button>)}
      </div>
    </section>

    <div className="grid gap-8 pt-6 sm:gap-12 sm:pt-9 lg:grid-cols-[minmax(0,1fr)_290px] lg:gap-[76px]">
      <section aria-labelledby="latest-title" aria-busy={busy}>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-7 sm:gap-4"><div><div className="eyebrow mb-2">{sortMode === "popular" ? "Popular stories" : "Latest stories"}</div><h2 id="latest-title" className="serif text-[29px] leading-tight sm:text-[31px]">{sortMode === "popular" ? "Readers are returning to" : "Fresh from the page"}</h2></div><div role="group" aria-label="Sort stories" className="flex items-center gap-1 rounded-full border border-[var(--line)] p-1">{(["latest", "popular"] as const).map((mode) => <button key={mode} type="button" onClick={() => changeSort(mode)} aria-pressed={sortMode === mode} className={`min-h-11 rounded-full px-3 text-[12px] capitalize transition-colors ${sortMode === mode ? "bg-[var(--terracotta-soft)] font-semibold text-[var(--terracotta)]" : "text-[var(--muted)] hover:bg-[var(--surface-muted)]"}`}>{mode}</button>)}</div></div>
        {error && <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] px-4 py-3 text-[13px] text-[var(--danger)]"><span>{error}</span><button type="button" onClick={() => void loadStories(active, sortMode)} className="min-h-10 shrink-0 rounded-md px-3 font-semibold underline underline-offset-2">Try again</button></div>}
        <AnimatePresence mode="wait" initial={false}>
          {busy ? <motion.div key="loading" initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduceMotion ? undefined : { opacity: 0 }} transition={{ duration: reduceMotion ? 0 : .18 }}><StoryListSkeleton featured/></motion.div>
            : lead ? <motion.div key={`stories-${active}`} initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -4 }} transition={{ duration: reduceMotion ? 0 : .22 }}>
              <StoryCard story={lead} featured/>
              {remaining.length > 0 && <div className="mt-7 grid gap-x-7 gap-y-8 border-t border-[var(--line)] pt-6 sm:mt-9 sm:gap-y-9 sm:pt-7 lg:grid-cols-2">{remaining.map((story) => <StoryCard key={story.blog_id} story={story}/>)}</div>}
            </motion.div>
            : error ? <motion.div key={`error-${active}`} initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} className="rounded-md border border-[var(--danger-border)] bg-[var(--danger-soft)] px-6 py-10 text-center"><h3 className="serif text-[25px]">Stories are taking a moment.</h3><p className="mx-auto mt-2 max-w-[390px] text-[14px] leading-6 text-[var(--text-secondary)]">This isn’t an empty feed—we couldn’t reach the story collection just now.</p><button type="button" onClick={() => void loadStories(active, sortMode)} className="btn-outline mt-5">Retry loading stories</button></motion.div>
            : <motion.div key={`empty-${active}`} initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} className="rounded-md border border-dashed border-[var(--border-strong)] px-6 py-12 text-center sm:px-12"><div aria-hidden="true" className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--terracotta-soft)] text-[var(--terracotta)]"><Sparkles size={19}/></div><h3 className="serif text-[25px]">The next good read is yours.</h3><p className="mx-auto mt-2 max-w-[390px] text-[14px] leading-6 text-[var(--text-secondary)]">There are no published stories here yet. Start a draft, or check back once writers share their first pieces.</p><Link href="/write" className="btn-primary mt-5">Write the first story <ArrowRight size={15}/></Link></motion.div>}
        </AnimatePresence>
      </section>
      <aside className="grid content-start gap-9 sm:grid-cols-2 lg:grid-cols-1">
        <section aria-labelledby="popular-title"><div className="mb-4 flex items-center gap-2 text-[var(--terracotta)]"><ArrowUpRight size={17}/><h2 id="popular-title" className="serif text-[23px] text-[var(--ink)]">Readers are into</h2></div>
          {trending.length ? <ol className="divide-y divide-[var(--line)]">{trending.slice(0, 5).map((story, index) => <li key={story.blog_id}><Link href={`/blog/${encodeURIComponent(story.blog_id)}`} className="group flex min-h-14 gap-3 py-4 first:pt-1"><span aria-label={`Rank ${index + 1}`} className="serif text-[23px] text-[var(--text-tertiary)]">{String(index + 1).padStart(2, "0")}</span><div className="min-w-0"><h3 className="serif break-words text-[17px] leading-5 transition-colors group-hover:text-[var(--terracotta)]">{story.title}</h3>{typeof story.activity?.total_reads === "number" && <p className="mt-1.5 text-[12px] text-[var(--muted)]">{story.activity.total_reads} reads</p>}</div></Link></li>)}</ol> : <p className="border-t border-[var(--line)] py-4 text-[13px] leading-6 text-[var(--muted)]">Popular stories will find their way here as readers settle in.</p>}
        </section>
        <section id="about" className="rounded-md border border-[var(--line)] bg-[var(--surface-muted)] p-5 sm:p-6"><div className="eyebrow mb-3">A place for good words</div><h3 className="serif text-[24px] leading-[1.1]">Your point of view belongs here.</h3><p className="mt-3 text-[14px] leading-6 text-[var(--text-secondary)]">Inkwell is an independent home for thoughtful stories—written by people with something to say.</p><Link href="/write" className="mt-4 inline-flex min-h-10 items-center gap-2 text-[13px] font-semibold text-[var(--terracotta)]">Start writing <ArrowUpRight size={15}/></Link></section>
      </aside>
    </div>

    <footer className="mt-16 border-t border-[var(--line)] py-7">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div><Link href="/" className="serif text-[22px] font-semibold tracking-[-.04em]">inkwell</Link><p className="mt-1 text-[13px] text-[var(--muted)]">A little room to think.</p></div>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-[var(--text-secondary)]"><Link className="hover:text-[var(--terracotta)]" href="/#about">About</Link><Link className="hover:text-[var(--terracotta)]" href="/stories">Explore</Link><Link className="hover:text-[var(--terracotta)]" href="/write">Write</Link><Link className="hover:text-[var(--terracotta)]" href="/dashboard">Your stories</Link></nav>
      </div>
      <p className="mt-5 border-t border-[var(--line)] pt-4 text-[11px] text-[var(--muted)]">© {new Date().getFullYear()} Inkwell. Stories worth your time.</p>
    </footer>
  </main>;
}
