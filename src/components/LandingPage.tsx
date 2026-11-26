"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight, BookBookmark, Pencil } from "runeicons-react";

export default function LandingPage() {
  const reduceMotion = useReducedMotion();
  return <main className="shell flex min-h-[calc(100svh-72px)] flex-col justify-center pb-10 pt-8 sm:pb-14 sm:pt-10">
    <div className="grid items-center gap-10 border-b border-[var(--line)] py-7 md:grid-cols-[1.02fr_.98fr] md:gap-12 md:py-12 lg:gap-16">
      <motion.section initial={reduceMotion ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduceMotion ? 0 : .45, ease: "easeOut" }} className="relative z-10">
        <div className="eyebrow mb-6 inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[var(--terracotta)]"/> A journal for curious minds</div>
        <h1 className="serif max-w-[690px] text-[clamp(48px,8vw,96px)] leading-[.94] tracking-[-.065em]">A little space<br/>for <span className="text-[var(--terracotta)]">good words.</span></h1>
        <p id="about" className="mt-6 max-w-[460px] text-[15px] leading-7 text-[var(--text-secondary)] sm:text-[16px]">Inkwell is a home for stories, essays and ideas shared by people who believe a thoughtful page is always worth turning.</p>
        <div className="mt-8 flex flex-wrap items-center gap-3"><Link href="/stories" className="btn-primary">Enter the journal <ArrowRight size={15}/></Link><Link href="/signup" className="btn-outline">Join Inkwell</Link></div>
        <div className="mt-10 flex max-w-[420px] items-center gap-3 border-t border-[var(--line)] pt-5 text-[11px] leading-5 text-[var(--muted)] sm:mt-12"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--line)] text-[var(--terracotta)]"><Pencil size={15}/></span><span>Made for the page, and the pause between paragraphs.</span></div>
      </motion.section>
      <motion.section initial={reduceMotion ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduceMotion ? 0 : .55, delay: reduceMotion ? 0 : .08, ease: "easeOut" }} className="relative mx-auto w-full max-w-[560px] md:mx-0" aria-label="Inkwell journal cover">
        <div className="absolute -left-4 -top-4 h-20 w-20 rounded-full border border-[var(--line)] sm:-left-6 sm:-top-6 sm:h-28 sm:w-28" aria-hidden="true"/>
        <div className="absolute -bottom-4 -right-3 h-20 w-20 rounded-full bg-[var(--terracotta-soft)] sm:-bottom-5 sm:-right-4 sm:h-24 sm:w-24" aria-hidden="true"/>
        <div className="relative overflow-hidden rounded-[6px] border border-[var(--line)] bg-[var(--surface)] p-2.5 shadow-[0_28px_80px_-56px_rgba(57,42,32,.25)] sm:p-3">
          <div className="relative aspect-[1.13] overflow-hidden rounded-[3px] bg-[var(--surface-muted)]"><img src="/editorial-cover.png" alt="An illustrated cover from the Inkwell journal" className="h-full w-full object-cover"/><div className="absolute inset-0 bg-gradient-to-t from-[var(--terracotta)]/35 via-transparent to-transparent"/><span className="absolute bottom-4 left-4 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--surface)]/90 text-[var(--terracotta)] sm:bottom-5 sm:left-5 sm:h-12 sm:w-12"><BookBookmark size={21}/></span></div>
          <div className="flex items-center justify-between gap-4 px-1.5 pb-1 pt-3 sm:px-2 sm:pt-4"><div><div className="eyebrow">Notes from the journal</div><p className="serif mt-1 text-[18px] sm:text-[20px]">Make room for a point of view.</p></div><span className="shrink-0 text-[10px] text-[var(--text-tertiary)] sm:text-[11px]">01 / 01</span></div>
        </div>
      </motion.section>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3 pt-5 text-[11px] text-[var(--muted)]"><span>Stories, essays and thoughtful observations.</span><Link href="/stories" className="inline-flex items-center gap-1.5 font-semibold text-[var(--terracotta)]">Browse the journal <ArrowUpRight size={13}/></Link></div>
  </main>;
}
