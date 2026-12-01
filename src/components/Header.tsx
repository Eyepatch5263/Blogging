"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, BookBookmark, CircleUser, Menu, Search, X } from "runeicons-react";
import ThemeToggle from "@/components/ThemeToggle";

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = useSession();
  const [query, setQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const reduceMotion = useReducedMotion();
  const menuButtonRef = useRef<HTMLButtonElement>(null);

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
  useEffect(() => {
    if (!mobileOpen) return;
    const firstLink = document.querySelector<HTMLAnchorElement>("#mobile-navigation a");
    firstLink?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setMobileOpen(false); menuButtonRef.current?.focus(); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const navClass = (href: string) => `${isActive(href) ? "font-semibold text-[var(--ink)]" : "text-[var(--ink-soft)]"} transition-colors hover:text-[var(--terracotta)]`;

  return <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--paper)]">
    <div className="shell flex min-h-[68px] items-center gap-4 sm:gap-7">
      <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Inkwell home" onClick={closeMenu}>
        <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[var(--terracotta-fill)] text-[var(--button-foreground)]"><BookBookmark size={18}/></span>
        <span className="serif text-[24px] font-semibold tracking-[-.04em]">inkwell</span>
      </Link>
      <nav className="hidden items-center gap-5 text-[13px] lg:flex" aria-label="Main navigation">
        <Link className={navClass("/stories")} href="/stories" aria-current={isActive("/stories") ? "page" : undefined}>Explore</Link>
        <Link className={navClass("/write")} href="/write" aria-current={isActive("/write") ? "page" : undefined}>Write</Link>
      </nav>
      <form onSubmit={submitSearch} role="search" className="ml-auto hidden h-10 min-w-0 items-center gap-2 rounded-[10px] border border-[var(--line)] bg-[var(--surface)] px-3.5 focus-within:border-[var(--focus-ring)] focus-within:ring-2 focus-within:ring-[var(--terracotta-soft)] lg:flex lg:w-[min(300px,30vw)]">
        <span className="text-[var(--muted)]"><Search size={16}/></span>
        <input aria-label="Search stories and writers" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search stories, writers…" className="min-w-0 flex-1 bg-transparent text-[12px] outline-none placeholder:text-[var(--text-tertiary)]"/>
        <button type="submit" aria-label="Submit search" className="icon-wrap min-h-9 min-w-9 rounded text-[var(--muted)] transition-colors hover:text-[var(--terracotta)]"><ArrowRight size={16}/></button>
      </form>
      <div className="hidden items-center gap-3 lg:flex">
        <ThemeToggle/>
        {session?.user ? <>
          <Link href={profileHref} className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-[var(--line)] bg-[var(--surface-muted)] text-[var(--terracotta)]" aria-label="Your profile">{session.user.image ? <img src={session.user.image} alt="" className="h-full w-full object-cover"/> : <CircleUser size={17}/>}</Link>
          <button onClick={() => signOut({ callbackUrl: "/" })} className="text-[12px] text-[var(--muted)] hover:text-[var(--ink)]">Sign out</button>
        </> : <>
          <Link href="/signin" className="text-[13px] font-medium text-[var(--ink-soft)] hover:text-[var(--terracotta)]">Sign in</Link>
          <Link href="/signup" className="btn-primary !min-h-[38px] !px-4">Join Inkwell</Link>
        </>}
      </div>
      <ThemeToggle className="ml-auto lg:hidden"/>
      <button ref={menuButtonRef} type="button" onClick={() => setMobileOpen((open) => !open)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] text-[var(--ink-soft)] transition-colors hover:bg-[var(--surface-muted)] lg:hidden" aria-label={mobileOpen ? "Close menu" : "Open menu"} aria-expanded={mobileOpen} aria-controls="mobile-navigation">
        {mobileOpen ? <X size={18}/> : <Menu size={18}/>}
      </button>
    </div>
    <AnimatePresence initial={false}>
      {mobileOpen && <motion.nav id="mobile-navigation" aria-label="Mobile navigation" initial={reduceMotion ? false : { opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={reduceMotion ? undefined : { opacity: 0, height: 0 }} transition={{ duration: reduceMotion ? 0 : .18, ease: "easeOut" }} className="overflow-hidden border-t border-[var(--line)] lg:hidden">
        <div className="shell grid gap-1 py-3">
          <form onSubmit={submitSearch} role="search" className="field flex min-h-11 items-center gap-2 !rounded-[10px]">
            <Search size={16}/><input aria-label="Search stories and writers" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search stories and writers…" className="min-w-0 flex-1 bg-transparent text-sm outline-none"/>
            <button type="submit" aria-label="Submit search" className="icon-wrap h-11 w-11 shrink-0 rounded-full hover:bg-[var(--surface-muted)]"><ArrowRight size={16}/></button>
          </form>
          <Link onClick={closeMenu} href="/stories" aria-current={isActive("/stories") ? "page" : undefined} className={`min-h-11 rounded-[10px] px-3 py-3 text-sm hover:bg-[var(--surface-muted)] ${isActive("/stories") ? "bg-[var(--surface-muted)] font-semibold text-[var(--ink)]" : "text-[var(--ink-soft)]"}`}>Explore stories</Link>
          <Link onClick={closeMenu} href="/write" aria-current={isActive("/write") ? "page" : undefined} className={`min-h-11 rounded-[10px] px-3 py-3 text-sm hover:bg-[var(--surface-muted)] ${isActive("/write") ? "bg-[var(--surface-muted)] font-semibold text-[var(--ink)]" : "text-[var(--ink-soft)]"}`}>Write a story</Link>
          {session?.user ? <>
            <Link onClick={closeMenu} href="/dashboard" className="rounded-[10px] px-3 py-3 text-sm hover:bg-[var(--surface-muted)]">Your stories</Link>
            <Link onClick={closeMenu} href={profileHref} className="rounded-[10px] px-3 py-3 text-sm hover:bg-[var(--surface-muted)]">Your profile</Link>
            <button onClick={() => { closeMenu(); void signOut({ callbackUrl: "/" }); }} className="rounded-[10px] px-3 py-3 text-left text-sm text-[var(--muted)] hover:bg-[var(--surface-muted)]">Sign out</button>
          </> : <div className="grid grid-cols-2 gap-2 py-2"><Link onClick={closeMenu} href="/signin" className="btn-outline">Sign in</Link><Link onClick={closeMenu} href="/signup" className="btn-primary">Join Inkwell</Link></div>}
        </div>
      </motion.nav>}
    </AnimatePresence>
  </header>;
}
