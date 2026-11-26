"use client";

import { motion, useReducedMotion } from "framer-motion";

function Shimmer({ className = "" }: { className?: string }) {
  const reduceMotion = useReducedMotion();
  return <motion.div
    aria-hidden="true"
    className={`skeleton-shape ${className}`}
    animate={reduceMotion ? { opacity: .62 } : { opacity: [.42, .78, .42] }}
    transition={reduceMotion ? { duration: 0 } : { duration: 1.35, repeat: Infinity, ease: "easeInOut" }}
  />;
}

export function StoryListSkeleton({ featured = false }: { featured?: boolean }) {
  return <div role="status" aria-label="Loading stories" aria-busy="true" className="grid gap-7">
    {Array.from({ length: featured ? 2 : 4 }, (_, index) => <article key={index} className={`grid gap-5 ${featured && index === 0 ? "sm:grid-cols-[1.18fr_.82fr] sm:items-center" : "grid-cols-[112px_1fr] sm:grid-cols-[150px_1fr]"}`}>
      <Shimmer className={`aspect-[1.4] w-full rounded-[5px] ${featured && index === 0 ? "sm:aspect-[1.38]" : ""}`}/>
      <div className="grid content-center gap-3 py-1">
        <Shimmer className="h-3 w-28 rounded-full"/>
        <Shimmer className="h-7 w-[86%] rounded-md"/>
        <Shimmer className="h-3 w-[72%] rounded-full"/>
        <Shimmer className="h-3 w-[58%] rounded-full"/>
      </div>
    </article>)}
  </div>;
}

export default function PageSkeleton() {
  return <main className="shell min-h-[70vh] pb-20 pt-10" aria-label="Loading Inkwell">
    <div className="grid gap-6 border-b border-[var(--line)] pb-10 md:grid-cols-[1.2fr_.8fr] md:items-end">
      <div className="grid gap-5"><Shimmer className="h-3 w-40 rounded-full"/><Shimmer className="h-16 w-[min(620px,92%)] rounded-md"/><Shimmer className="h-4 w-[min(440px,85%)] rounded-full"/><Shimmer className="h-4 w-[min(360px,72%)] rounded-full"/></div>
      <Shimmer className="hidden h-20 w-full rounded-md md:block"/>
    </div>
    <div className="flex gap-2 border-b border-[var(--line)] py-5"><Shimmer className="h-9 w-24 rounded-full"/><Shimmer className="h-9 w-20 rounded-full"/><Shimmer className="h-9 w-24 rounded-full"/></div>
    <div className="grid gap-12 pt-9 lg:grid-cols-[minmax(0,1fr)_290px] lg:gap-[76px]">
      <div className="grid gap-6"><Shimmer className="h-8 w-56 rounded-md"/><StoryListSkeleton featured/></div>
      <div className="hidden content-start gap-4 lg:grid"><Shimmer className="h-7 w-48 rounded-md"/><Shimmer className="h-14 w-full rounded-md"/><Shimmer className="h-14 w-full rounded-md"/><Shimmer className="mt-4 h-40 w-full rounded-md"/></div>
    </div>
    <span className="sr-only">Loading stories…</span>
  </main>;
}
