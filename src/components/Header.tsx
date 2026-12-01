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
  const isHome = pathname === "/";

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
  const navClass = (href: string) => `masthead-link ${isActive(href) ? "is-current" : ""}`;
  const searchForm = <form onSubmit={submitSearch} role="search" className="masthead-search">
    <Search size={16} aria-hidden="true"/>
    <input aria-label="Search stories and writers" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search stories, writers…"/>
    <button type="submit" aria-label="Submit search"><ArrowRight size={16}/></button>
  </form>;
  const accountActions = <div className="masthead-account">
    <ThemeToggle/>
    {session?.user ? <>
      <Link href={profileHref} className="masthead-profile" aria-label="Your profile">{session.user.image ? <img src={session.user.image} alt=""/> : <CircleUser size={18}/>}</Link>
      <button type="button" onClick={() => signOut({ callbackUrl: "/" })} className="masthead-signout">Sign out</button>
    </> : <>
      <Link href="/signin" className="masthead-signin">Sign in</Link>
      <Link href="/signup" className="btn-primary masthead-join">Join Inkwell</Link>
    </>}
  </div>;

  return <header className={`global-header ${isHome ? "global-header--front" : "global-header--section"}`}>
    {isHome ? <>
      <div className="front-masthead shell">
        <div className="front-masthead__topline"><span>AN INDEPENDENT JOURNAL</span><span>STORIES WORTH YOUR TIME</span></div>
        <Link href="/" className="front-masthead__brand" aria-label="Inkwell home" onClick={closeMenu}>
          <span className="front-masthead__mark" aria-hidden="true"><BookBookmark size={25}/></span>
          <span>Inkwell</span>
        </Link>
        <p className="front-masthead__tagline">A little room to think.</p>
        <div className="front-masthead__navigation">
          <nav className="masthead-links" aria-label="Main navigation">
            <Link className={navClass("/stories")} href="/stories" aria-current={isActive("/stories") ? "page" : undefined}>Explore</Link>
            <Link className={navClass("/write")} href="/write" aria-current={isActive("/write") ? "page" : undefined}>Write</Link>
          </nav>
          {searchForm}
          {accountActions}
        </div>
      </div>
      <div className="global-header__mobile shell">
        <Link href="/" className="global-header__mobile-brand" aria-label="Inkwell home" onClick={closeMenu}><BookBookmark size={19} aria-hidden="true"/><span>Inkwell</span><small>A little room to think.</small></Link>
        <div className="global-header__mobile-actions"><ThemeToggle/><button ref={menuButtonRef} type="button" onClick={() => setMobileOpen((open) => !open)} aria-label={mobileOpen ? "Close menu" : "Open menu"} aria-expanded={mobileOpen} aria-controls="mobile-navigation">{mobileOpen ? <X size={18}/> : <Menu size={18}/>}</button></div>
      </div>
    </> : <div className="global-header__bar shell">
      <Link href="/" className="global-header__section-brand" aria-label="Inkwell home" onClick={closeMenu}><BookBookmark size={19} aria-hidden="true"/><span>Inkwell</span></Link>
      <nav className="masthead-links global-header__section-links" aria-label="Main navigation">
        <Link className={navClass("/stories")} href="/stories" aria-current={isActive("/stories") ? "page" : undefined}>Explore</Link>
        <Link className={navClass("/write")} href="/write" aria-current={isActive("/write") ? "page" : undefined}>Write</Link>
      </nav>
      {searchForm}
      <div className="global-header__section-account">{accountActions}</div>
      <div className="global-header__mobile-actions global-header__section-mobile"><ThemeToggle/><button ref={menuButtonRef} type="button" onClick={() => setMobileOpen((open) => !open)} aria-label={mobileOpen ? "Close menu" : "Open menu"} aria-expanded={mobileOpen} aria-controls="mobile-navigation">{mobileOpen ? <X size={18}/> : <Menu size={18}/>}</button></div>
    </div>}
    <AnimatePresence initial={false}>
      {mobileOpen && <motion.nav id="mobile-navigation" aria-label="Mobile navigation" initial={reduceMotion ? false : { opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={reduceMotion ? undefined : { opacity: 0, height: 0 }} transition={{ duration: reduceMotion ? 0 : .18, ease: "easeOut" }} className="global-header__mobile-nav">
        <div className="shell global-header__mobile-nav-inner">
          <form onSubmit={submitSearch} role="search" className="mobile-search"><Search size={16} aria-hidden="true"/><input aria-label="Search stories and writers" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search stories and writers…"/><button type="submit" aria-label="Submit search"><ArrowRight size={16}/></button></form>
          <Link onClick={closeMenu} href="/stories" aria-current={isActive("/stories") ? "page" : undefined}>Explore stories</Link>
          <Link onClick={closeMenu} href="/write" aria-current={isActive("/write") ? "page" : undefined}>Write a story</Link>
          {session?.user ? <>
            <Link onClick={closeMenu} href="/dashboard">Your stories</Link>
            <Link onClick={closeMenu} href={profileHref}>Your profile</Link>
            <button type="button" onClick={() => { closeMenu(); void signOut({ callbackUrl: "/" }); }}>Sign out</button>
          </> : <div className="global-header__mobile-auth"><Link onClick={closeMenu} href="/signin" className="btn-outline">Sign in</Link><Link onClick={closeMenu} href="/signup" className="btn-primary">Join Inkwell</Link></div>}
        </div>
      </motion.nav>}
    </AnimatePresence>
  </header>;
}
