"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useState } from "react";
import { ArrowRight, BookBookmark, CircleUser, FilePenLine, Menu, Search, X } from "runeicons-react";

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = useSession();
  const [query, setQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = query.trim();
    if (value) router.push(`/search/${encodeURIComponent(value)}`);
  };
  const profileHref = session?.user ? `/user/${encodeURIComponent(session.user.username ?? session.user.id)}` : "/signin";
  return <header className="border-b border-[var(--line)] bg-[var(--paper)]">
    <div className="shell flex h-[74px] items-center gap-8">
      <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Inkwell home"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--moss)] text-[#f7f6f2]"><BookBookmark size={19}/></span><span className="serif text-[25px] font-semibold tracking-[-.045em]">inkwell</span></Link>
      <nav className="hidden items-center gap-6 text-[13px] text-[#667068] md:flex" aria-label="Main navigation"><Link className={pathname === "/stories" ? "text-[var(--ink)]" : "hover:text-[var(--ink)]"} href="/stories">Stories</Link><Link className="hover:text-[var(--ink)]" href="/#about">About</Link></nav>
      <form onSubmit={submitSearch} className="ml-auto hidden h-10 w-[min(330px,30vw)] items-center gap-2 rounded-full border border-[#e3e4dc] bg-[#fbfaf6] px-3.5 sm:flex"><span className="text-[#7e867d]"><Search size={16}/></span><input aria-label="Search stories and writers" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search stories, writers…" className="min-w-0 flex-1 bg-transparent text-[12px] outline-none placeholder:text-[#8b9289]"/><button aria-label="Submit search" className="icon-wrap text-[#7e867d] hover:text-[var(--moss)]"><ArrowRight size={16}/></button></form>
      <div className="hidden items-center gap-4 sm:flex">{session?.user ? <><Link href="/write" className="inline-flex items-center gap-2 text-[13px] font-medium text-[#58645b] hover:text-[var(--moss)]"><FilePenLine size={17}/> Write</Link><Link href={profileHref} className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-[#d9ded7] bg-[#e8ede6] text-[var(--moss)]" aria-label="Your profile">{session.user.image ? <img src={session.user.image} alt="" className="h-full w-full object-cover"/> : <CircleUser size={17}/>}</Link><button onClick={() => signOut({ callbackUrl: "/" })} className="text-[12px] text-[#7c827b] hover:text-[var(--ink)]">Sign out</button></> : <><Link href="/signin" className="text-[13px] font-medium text-[#58645b] hover:text-[var(--ink)]">Sign in</Link><Link href="/signup" className="btn-primary !min-h-[38px] !px-4">Join Inkwell</Link></>}</div>
      <button onClick={() => setMobileOpen((open) => !open)} className="ml-auto flex h-10 w-10 items-center justify-center rounded-full border border-[var(--line)] sm:hidden" aria-label={mobileOpen ? "Close menu" : "Open menu"}>{mobileOpen ? <X size={18}/> : <Menu size={18}/>}</button>
    </div>
    {mobileOpen && <div className="shell grid gap-3 border-t border-[var(--line)] py-4 sm:hidden"><form onSubmit={submitSearch} className="field flex items-center gap-2 !min-h-11 !rounded-full"><Search size={16}/><input aria-label="Search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search stories and writers…" className="min-w-0 flex-1 bg-transparent text-sm outline-none"/></form><Link onClick={() => setMobileOpen(false)} href="/stories" className="py-2 text-sm">Stories</Link>{session?.user ? <><Link onClick={() => setMobileOpen(false)} href="/write" className="py-2 text-sm">Write a story</Link><Link onClick={() => setMobileOpen(false)} href="/dashboard" className="py-2 text-sm">Your stories</Link><button onClick={() => signOut({ callbackUrl: "/" })} className="py-2 text-left text-sm">Sign out</button></> : <div className="flex gap-3 py-2"><Link href="/signin" className="btn-outline">Sign in</Link><Link href="/signup" className="btn-primary">Join Inkwell</Link></div>}</div>}
  </header>;
}
