"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import { ArrowRight, BookBookmark, CircleUser, FilePenLine, Menu, Search, X } from "runeicons-react";
import ThemeToggle from "@/components/ThemeToggle";

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = useSession();
  const [query, setQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const reduceMotion = useReducedMotion();

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = query.trim();
    if (value) {
      setMobileOpen(false);
      router.push(`/search/${encodeURIComponent(value)}`);
    }
  };
  const profileHref = session?.user ? `/user/${encodeURIComponent(session.user.username ?? session.user.id)}` : "/signin";
  const closeMenu = () => setMobileOpen(false);

  return <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[color:var(--paper)]/95 backdrop-blur-md">
    <div className="shell flex min-h-[72px] items-center gap-4 sm:gap-6">
      <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Inkwell home" onClick={closeMenu}>
        <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[var(--moss)] text-[var(--paper)]"><BookBookmark size={19}/></span>
        <span className="serif text-[25px] font-semibold tracking-[-.045em]">inkwell</span>
      </Link>
      <nav className="hidden items-center gap-6 text-[13px] text-[var(--ink-soft)] md:flex" aria-label="Main navigation">
        <Link className={pathname === "/stories" ? "font-semibold text-[var(--ink)]" : "transition-colors hover:text-[var(--ink)]"} href="/stories">Stories</Link>
        <Link className="transition-colors hover:text-[var(--ink)]" href="/#about">About</Link>
      </nav>
      <form onSubmit={submitSearch} role="search" className="ml-auto hidden h-10 items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 md:flex md:w-[min(220px,24vw)] lg:w-[min(330px,30vw)]">
        <span className="text-[var(--muted)]"><Search size={16}/></span>
        <input aria-label="Search stories and writers" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search stories, writers…" className="min-w-0 flex-1 bg-transparent text-[12px] outline-none placeholder:text-[var(--text-tertiary)]"/>
        <button type="submit" aria-label="Submit search" className="icon-wrap rounded-full p-1 text-[var(--muted)] transition-colors hover:text-[var(--moss)]"><ArrowRight size={16}/></button>
      </form>
      <div className="hidden items-center gap-4 md:flex">
        <ThemeToggle/>
        {session?.user ? <>
          <Link href="/write" className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--ink-soft)] hover:text-[var(--moss)]"><FilePenLine size={17}/> Write</Link>
          <Link href={profileHref} className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-[var(--line)] bg-[var(--moss-soft)] text-[var(--moss)]" aria-label="Your profile">{session.user.image ? <img src={session.user.image} alt="" className="h-full w-full object-cover"/> : <CircleUser size={17}/>}</Link>
          <button onClick={() => signOut({ callbackUrl: "/" })} className="text-[12px] text-[var(--muted)] hover:text-[var(--ink)]">Sign out</button>
        </> : <>
          <Link href="/signin" className="text-[13px] font-medium text-[var(--ink-soft)] hover:text-[var(--ink)]">Sign in</Link>
          <Link href="/signup" className="btn-primary !min-h-[38px] !px-4">Join Inkwell</Link>
        </>}
      </div>
      <ThemeToggle className="ml-auto md:hidden"/>
      <button type="button" onClick={() => setMobileOpen((open) => !open)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] md:hidden" aria-label={mobileOpen ? "Close menu" : "Open menu"} aria-expanded={mobileOpen} aria-controls="mobile-navigation">
        {mobileOpen ? <X size={18}/> : <Menu size={18}/>}
      </button>
    </div>
    <AnimatePresence initial={false}>
      {mobileOpen && <motion.div id="mobile-navigation" initial={reduceMotion ? false : { opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={reduceMotion ? undefined : { opacity: 0, height: 0 }} transition={{ duration: reduceMotion ? 0 : .2, ease: "easeOut" }} className="overflow-hidden border-t border-[var(--line)] md:hidden">
        <div className="shell grid gap-2 py-4">
          <form onSubmit={submitSearch} role="search" className="field flex min-h-11 items-center gap-2 !rounded-full">
            <Search size={16}/><input aria-label="Search stories and writers" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search stories and writers…" className="min-w-0 flex-1 bg-transparent text-sm outline-none"/>
            <button type="submit" aria-label="Submit search" className="icon-wrap p-1"><ArrowRight size={16}/></button>
          </form>
          <Link onClick={closeMenu} href="/stories" className="rounded-lg px-3 py-3 text-sm hover:bg-[var(--surface-muted)]">Stories</Link>
          <Link onClick={closeMenu} href="/#about" className="rounded-lg px-3 py-3 text-sm hover:bg-[var(--surface-muted)]">About Inkwell</Link>
          {session?.user ? <>
            <Link onClick={closeMenu} href="/write" className="rounded-lg px-3 py-3 text-sm hover:bg-[var(--surface-muted)]">Write a story</Link>
            <Link onClick={closeMenu} href="/dashboard" className="rounded-lg px-3 py-3 text-sm hover:bg-[var(--surface-muted)]">Your stories</Link>
            <Link onClick={closeMenu} href={profileHref} className="rounded-lg px-3 py-3 text-sm hover:bg-[var(--surface-muted)]">Your profile</Link>
            <button onClick={() => { closeMenu(); void signOut({ callbackUrl: "/" }); }} className="rounded-lg px-3 py-3 text-left text-sm text-[var(--muted)] hover:bg-[var(--surface-muted)]">Sign out</button>
          </> : <div className="grid grid-cols-2 gap-2 py-2"><Link onClick={closeMenu} href="/signin" className="btn-outline">Sign in</Link><Link onClick={closeMenu} href="/signup" className="btn-primary">Join Inkwell</Link></div>}
        </div>
      </motion.div>}
    </AnimatePresence>
  </header>;
}
