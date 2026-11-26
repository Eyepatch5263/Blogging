"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Pencil, Sparkles } from "runeicons-react";
import StoryCard from "@/components/StoryCard";
import type { Story } from "@/types/blog";

const categories = ["anime", "music", "politics", "hollywood", "movies", "technology", "food", "travel", "games"];
export default function HomeFeed({ initialStories, initialTrending }: { initialStories: Story[]; initialTrending: Story[] }) {
  const [stories, setStories] = useState(initialStories);
  const [trending, setTrending] = useState(initialTrending);
  const [active, setActive] = useState("all");
  const [busy, setBusy] = useState(false);
  const chooseCategory = async (value: string) => {
    setActive(value);
    setBusy(true);
    try {
      const response = await fetch(value === "all" ? "/api/v1/latest-blog" : "/api/v1/search-blog", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(value === "all" ? { page: 1 } : { tag: value, page: 1 }),
      });
      const data = await response.json();
      setStories(data.blogs ?? []);
    } finally { setBusy(false); }
  };
  const lead = stories[0];
  const remaining = lead ? stories.slice(1) : [];
  return <main className="shell pb-20">
    <section className="grid items-end gap-7 border-b border-[var(--line)] py-11 md:grid-cols-[1.3fr_.7fr] md:py-16">
      <div>
        <div className="eyebrow mb-5 inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[var(--moss)]"/> A journal for curious minds</div>
        <h1 className="serif max-w-[780px] text-[clamp(42px,7vw,82px)] leading-[.99] tracking-[-.055em]">Stories worth<br className="hidden sm:block"/> your <span className="text-[var(--moss)]">time.</span></h1>
        <p className="mt-5 max-w-[520px] text-[15px] leading-7 text-[#6e776f]">Ideas, observations and useful perspectives from people who care about what they put into the world.</p>
      </div>
      <div className="flex items-center gap-4 md:justify-end">
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#dfe3dc] bg-[#f2f2ec] text-[var(--moss)]"><Pencil size={21}/></div>
        <div className="max-w-[210px]"><p className="serif text-[19px] leading-6">A little room to think.</p><p className="mt-1 text-[12px] text-[#7b837a]">Made for reading, made by readers.</p></div>
      </div>
    </section>
    <section id="topics" className="border-b border-[var(--line)] py-5">
      <div className="mb-3 flex items-center gap-2"><span className="eyebrow">Browse by interest</span><span className="text-[#9aa198]"><ArrowRight size={13}/></span></div>
      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Story categories">
        <button onClick={() => chooseCategory("all")} role="tab" aria-selected={active === "all"} className={`relative shrink-0 rounded-full px-3.5 py-2 text-[12px] transition-colors ${active === "all" ? "bg-[#e8ede6] font-semibold text-[#315c4d]" : "text-[#717970] hover:bg-[#efefe9]"}`}>Everything</button>
        {categories.map((category) => <button key={category} onClick={() => chooseCategory(category)} role="tab" aria-selected={active === category} className={`relative shrink-0 rounded-full px-3.5 py-2 text-[12px] capitalize transition-colors ${active === category ? "bg-[#e8ede6] font-semibold text-[#315c4d]" : "text-[#717970] hover:bg-[#efefe9]"}`}>{category}</button>)}
      </div>
    </section>
    <div className="grid gap-12 pt-9 lg:grid-cols-[minmax(0,1fr)_290px] lg:gap-[76px]">
      <section aria-labelledby="latest-title">
        <div className="mb-7 flex items-end justify-between"><div><div className="eyebrow mb-2">The latest</div><h2 id="latest-title" className="serif text-[31px] leading-tight">Fresh from the page</h2></div><span className="hidden text-[11px] text-[#899088] sm:block">Thoughtful reads, updated daily</span></div>
        {lead ? <>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .35 }}><StoryCard story={lead} featured/></motion.div>
          {remaining.length > 0 && <div className="mt-9 grid gap-7 border-t border-[var(--line)] pt-7">{remaining.map((story) => <StoryCard key={story.blog_id} story={story}/>)}</div>}
          {busy && <p className="mt-6 text-sm text-[#7b837a]">Finding stories…</p>}
        </> : <div className="rounded-[4px] border border-dashed border-[#d6dbd3] px-7 py-12 text-center sm:px-12"><div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#e9eee8] text-[var(--moss)]"><Sparkles size={19}/></div><h3 className="serif text-[25px]">The next good read is yours.</h3><p className="mx-auto mt-2 max-w-[390px] text-[13px] leading-6 text-[#778078]">There are no published stories here yet. Start a draft, or check back once writers share their first pieces.</p><Link href="/write" className="btn-primary mt-5">Write the first story <ArrowRight size={15}/></Link></div>}
      </section>
      <aside className="space-y-9">
        <section><div className="mb-4 flex items-center gap-2 text-[var(--moss)]"><ArrowUpRight size={17}/><h2 className="serif text-[23px] text-[var(--ink)]">Readers are into</h2></div>
          {trending.length ? <div className="divide-y divide-[var(--line)]">{trending.slice(0, 5).map((story, index) => <Link key={story.blog_id} href={`/blog/${encodeURIComponent(story.blog_id)}`} className="group flex gap-3 py-4 first:pt-1"><span className="serif text-[23px] text-[#b7beb6]">0{index + 1}</span><div><h3 className="serif text-[17px] leading-5 group-hover:text-[var(--moss)]">{story.title}</h3><p className="mt-1.5 text-[11px] text-[#828a81]">{story.activity?.total_reads ?? 0} reads</p></div></Link>)}</div> : <p className="border-t border-[var(--line)] py-4 text-[12px] leading-6 text-[#7d857c]">Popular stories will find their way here as readers settle in.</p>}
        </section>
        <section className="rounded-[4px] bg-[#e8ece5] p-5 sm:p-6"><div className="eyebrow mb-3">Write something</div><h3 className="serif text-[24px] leading-[1.1]">Your point of view belongs here.</h3><p className="mt-3 text-[12px] leading-6 text-[#67746a]">Draft an idea, share a story, or collect your notes for later.</p><Link href="/write" className="mt-4 inline-flex items-center gap-2 text-[12px] font-semibold text-[var(--moss)]">Open the editor <ArrowUpRight size={15}/></Link></section>
      </aside>
    </div>
    <footer className="mt-16 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] py-6 text-[11px] text-[#838b82]"><span>© {new Date().getFullYear()} Inkwell. A little room to think.</span><div className="flex gap-4"><Link href="/dashboard">Your stories</Link><Link href="/signup">Join the community</Link></div></footer>
  </main>;
}
