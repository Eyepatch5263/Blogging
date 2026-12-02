"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Pencil, Sparkles } from "runeicons-react";
import StoryCard from "@/components/StoryCard";
import { StoryListSkeleton } from "@/components/PageSkeleton";
import type { Story } from "@/types/blog";
import { storyTopics } from "@/lib/topics";

type FeedVariant = "home" | "explore";

export default function HomeFeed({
  initialStories,
  initialTrending,
  initialError = false,
  variant = "home",
}: {
  initialStories: Story[];
  initialTrending: Story[];
  initialError?: boolean;
  variant?: FeedVariant;
}) {
  const [stories, setStories] = useState(initialStories);
  const [trending] = useState(initialTrending);
  const [active, setActive] = useState("all");
  const [sortMode, setSortMode] = useState<"latest" | "popular">("latest");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError ? "We couldn’t load stories just now." : "");
  const requestId = useRef(0);
  const appliedSelection = useRef<{ category: string; mode: "latest" | "popular" }>({ category: "all", mode: "latest" });
  const reduceMotion = useReducedMotion();
  const isExplore = variant === "explore";

  const loadStories = async (category: string, mode: "latest" | "popular") => {
    setBusy(true);
    setError("");
    const request = ++requestId.current;
    try {
      const response = mode === "popular" && category === "all"
        ? await fetch("/api/v1/trending-blog")
        : await fetch(category === "all" ? "/api/v1/latest-blog" : "/api/v1/search-blog", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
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
  const changeSort = (mode: "latest" | "popular") => {
    setSortMode(mode);
    void loadStories(active, mode);
  };

  const lead = stories[0];
  const remaining = lead ? stories.slice(1) : [];
  const topicOptions = [{ label: "Everything", tag: "all" }, ...storyTopics];

  return <main className={`journal-page shell pb-14 sm:pb-20 ${isExplore ? "journal-page--explore" : "journal-page--home"}`}>
    {isExplore ? <section className="archive-intro">
      <div className="eyebrow">The Inkwell journal · Explore</div>
      <div className="archive-intro__body">
        <h1 className="serif">Find your next <em>good read.</em></h1>
        <p>Browse thoughtful stories, fresh perspectives and the ideas readers return to.</p>
      </div>
    </section> : <section className="front-intro">
      <div className="front-intro__topline"><span className="eyebrow">Independent stories, thoughtfully told</span><span className="front-intro__edition">A journal for curious minds</span></div>
      <div className="front-intro__grid">
        <h1 className="serif">Stories worth<br className="hidden sm:block"/> your <em>time.</em></h1>
        <div className="front-intro__aside">
          <p>Ideas that stay with you. Perspectives that make you think. Stories written by people who have something to say.</p>
          <div className="front-intro__actions">
            <Link href="/stories" className="btn-primary">Explore Stories <ArrowRight size={15}/></Link>
            <Link href="/write" className="btn-outline">Start Writing <Pencil size={15}/></Link>
          </div>
        </div>
      </div>
    </section>}

    <section id="topics" className="interest-rail" aria-label="Browse stories by interest">
      <div className="interest-rail__heading"><span className="eyebrow">Browse by interest</span></div>
      <div className="interest-rail__items" role="group" aria-label="Filter stories by topic">
        {topicOptions.map(({ label, tag }) => <button key={tag} type="button" onClick={() => { if (tag !== active) chooseCategory(tag); }} aria-pressed={active === tag} className={`interest-chip ${active === tag ? "is-active" : ""}`}>
          {active === tag && <motion.span layoutId="active-category" className="interest-chip__active" transition={{ duration: reduceMotion ? 0 : .2 }}/>}<span className="interest-chip__label">{label}</span>
        </button>)}
      </div>
      <label className="interest-rail__mobile"><span className="eyebrow">Topic</span><select value={active} aria-label="Filter stories by topic" onChange={(event) => { if (event.currentTarget.value !== active) chooseCategory(event.currentTarget.value); }}>
        {topicOptions.map(({ label, tag }) => <option key={tag} value={tag}>{label}</option>)}
      </select></label>
    </section>

    {!isExplore && <section className="cover-section" aria-labelledby="cover-title" aria-busy={busy}>
      <div className="section-heading section-heading--cover">
        <div><span className="eyebrow">Selected from the journal</span><h2 id="cover-title" className="serif">The cover story</h2></div>
        <span className="section-heading__note">A little room to think.</span>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        {busy ? <motion.div key="cover-loading" initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduceMotion ? undefined : { opacity: 0 }}><StoryListSkeleton featured/></motion.div>
          : lead ? <motion.div key={`cover-${active}-${sortMode}`} initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -4 }} transition={{ duration: reduceMotion ? 0 : .22 }}><StoryCard story={lead} featured/></motion.div>
            : error ? <div role="alert" className="journal-empty journal-empty--error"><h3 className="serif">Stories are taking a moment.</h3><p>This isn’t an empty feed—we couldn’t reach the story collection just now.</p><button type="button" onClick={() => void loadStories(active, sortMode)} className="btn-outline">Retry loading stories</button></div>
              : <div className="journal-empty"><div aria-hidden="true" className="journal-empty__mark"><Sparkles size={18}/></div><h3 className="serif">The next good read is yours.</h3><p>There are no published stories here yet. Start a draft, or check back once writers share their first pieces.</p><Link href="/write" className="btn-primary">Write the first story <ArrowRight size={15}/></Link></div>}
      </AnimatePresence>
    </section>}

    <div className={`journal-columns ${isExplore ? "journal-columns--archive" : ""}`}>
      <section className="journal-list" aria-labelledby="latest-title" aria-busy={busy}>
        <div className="section-heading section-heading--list">
          <div><span className="eyebrow">{isExplore ? "The journal index" : sortMode === "popular" ? "Most read" : "Fresh from the page"}</span><h2 id="latest-title" className="serif">{isExplore ? "Explore stories" : sortMode === "popular" ? "Readers are returning to" : "Latest stories"}</h2></div>
          <div role="group" aria-label="Sort stories" className="sort-control">{(["latest", "popular"] as const).map((mode) => <button key={mode} type="button" onClick={() => changeSort(mode)} aria-pressed={sortMode === mode} className={`sort-control__button ${sortMode === mode ? "is-active" : ""}`}>{mode}</button>)}</div>
        </div>
        {error && (isExplore || stories.length > 0) && <div role="alert" className="journal-alert"><span>{error}</span><button type="button" onClick={() => void loadStories(active, sortMode)}>Try again</button></div>}
        <AnimatePresence mode="wait" initial={false}>
          {busy ? <motion.div key="list-loading" initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduceMotion ? undefined : { opacity: 0 }} transition={{ duration: reduceMotion ? 0 : .18 }}><StoryListSkeleton/></motion.div>
            : (isExplore ? stories : remaining).length ? <motion.div key={`list-${active}-${sortMode}-${variant}`} className="story-grid" initial={reduceMotion ? false : { opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -3 }} transition={{ duration: reduceMotion ? 0 : .2 }}>
              {(isExplore ? stories : remaining).map((story) => <StoryCard key={story.blog_id} story={story}/>)}</motion.div>
              : error ? null
                : lead && !isExplore ? <div className="journal-empty journal-empty--compact"><p>More stories will appear here as the journal grows.</p></div>
                  : <div className="journal-empty journal-empty--compact"><p>No published stories in this section yet. Try another interest or explore all stories.</p><button type="button" className="text-link" onClick={() => chooseCategory("all")}>Show everything <ArrowRight size={14}/></button></div>}
        </AnimatePresence>
      </section>

      <aside className="journal-sidebar">
        <section className="trending-panel" aria-labelledby="popular-title">
          <div className="trending-panel__heading"><span className="eyebrow">The reading list</span><h2 id="popular-title" className="serif"><ArrowUpRight size={18}/> Readers are into</h2></div>
          {trending.length ? (
            <ol className="trending-list">{trending.slice(0, 5).map((story, index) => <li key={story.blog_id} className="trending-list__item"><Link href={`/blog/${encodeURIComponent(story.blog_id)}`} className="trending-list__link"><span className="trending-list__rank" aria-label={`Rank ${index + 1}`}>{String(index + 1).padStart(2, "0")}</span><span className="trending-list__story"><span className="trending-list__title">{story.title}</span>{typeof story.activity?.total_reads === "number" && <span className="trending-list__reads">{story.activity.total_reads} reads</span>}</span></Link></li>)}</ol>
          ) : (
            <p className="trending-panel__empty">{initialError ? "The reading list couldn’t load just now." : "Popular stories will find their way here as readers settle in."}</p>
          )}
        </section>
        <section id="about" className="community-note"><span className="eyebrow">A place for good words</span><h2 className="serif">Your point of view belongs here.</h2><p>Inkwell is an independent home for thoughtful stories—written by people with something to say.</p><Link href="/write" className="text-link">Start writing <ArrowUpRight size={15}/></Link></section>
      </aside>
    </div>

    <footer className="journal-footer">
      <div className="journal-footer__brand"><Link href="/" className="serif">Inkwell</Link><p>A little room to think.</p></div>
      <nav aria-label="Footer navigation" className="journal-footer__links"><Link href="/#about">About</Link><Link href="/stories">Explore</Link><Link href="/write">Write</Link><Link href="/dashboard">Your stories</Link></nav>
      <p className="journal-footer__copyright">© {new Date().getFullYear()} Inkwell. Stories worth your time.</p>
    </footer>
  </main>;
}
