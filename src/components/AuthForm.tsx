"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { ArrowRight, CircleUser, Lock } from "runeicons-react";

export default function AuthForm({ mode, googleEnabled }: { mode: "signin" | "signup"; googleEnabled: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const signup = mode === "signup";
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(""); setLoading(true);
    try {
      if (signup) {
        const response = await fetch("/api/v1/auth/signup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, email, password }) });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not create your account");
      }
      const result = await signIn("credentials", { email, password, redirect: false, callbackUrl: "/dashboard" });
      if (result?.error) throw new Error("Those details didn’t match. Check your email and password.");
      router.push("/dashboard"); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Please try again."); }
    finally { setLoading(false); }
  };
  return <main className="shell grid min-h-[calc(100svh-72px)] items-center gap-9 py-10 md:grid-cols-[.9fr_1.1fr] md:gap-16 md:py-12">
    <section className="md:py-8"><div className="eyebrow">{signup ? "A place at the table" : "Welcome back"}</div><h1 className="serif mt-4 max-w-[580px] text-[clamp(42px,6vw,68px)] leading-[.98] tracking-[-.05em]">{signup ? "Start with a story." : "Good to see you again."}</h1><p className="mt-5 max-w-[430px] text-[14px] leading-7 text-[var(--text-secondary)]">{signup ? "Make a little room for your words. Inkwell is a quiet home for the things you want to share." : "Pick up where you left off, or make a little space for a new idea."}</p><div className="mt-8 hidden max-w-[400px] items-center gap-3 border-t border-[var(--line)] pt-5 text-[12px] text-[var(--muted)] md:flex"><span className="h-1.5 w-1.5 rounded-full bg-[var(--terracotta)]"/> Thoughtful stories. A little room to think.</div></section>
    <section className="surface mx-auto w-full max-w-[470px] rounded-[8px] p-5 shadow-[0_24px_70px_-58px_rgba(57,42,32,.25)] sm:p-8">
      <div className="mb-6 flex items-center gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--terracotta-soft)] text-[var(--terracotta)]"><CircleUser size={19}/></div><div className="min-w-0"><h2 className="serif text-[22px] sm:text-[23px]">{signup ? "Create your account" : "Sign in to Inkwell"}</h2><p className="mt-0.5 text-[12px] text-[var(--muted)]">{signup ? "A fresh start for your next good idea." : "Your reading and writing space is waiting."}</p></div></div>
      <form onSubmit={submit} className="grid gap-4">
        {signup && <label className="grid gap-1.5 text-[12px] font-medium text-[var(--ink-soft)]">Your name<input className="field" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} minLength={3} maxLength={80} required placeholder="How should we address you?"/></label>}
        <label className="grid gap-1.5 text-[12px] font-medium text-[var(--ink-soft)]">Email address<input className="field" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="you@example.com"/></label>
        <label className="grid gap-1.5 text-[12px] font-medium text-[var(--ink-soft)]">Password<span className="relative"><input className="field pr-10" type="password" autoComplete={signup ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} minLength={signup ? 10 : 1} maxLength={72} required placeholder={signup ? "At least 10 characters" : "Your password"}/><span className="absolute right-3 top-3 text-[var(--muted)]"><Lock size={16}/></span></span></label>
        {error && <p role="alert" className="rounded-md border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 text-[12px] text-[var(--danger)]">{error}</p>}
        <button disabled={loading} className="btn-primary mt-1 w-full">{loading ? "One moment…" : signup ? "Create account" : "Sign in"}<ArrowRight size={15}/></button>
      </form>
      {googleEnabled && <><div className="my-5 flex items-center gap-3 text-[10px] uppercase tracking-widest text-[var(--muted)]"><span className="h-px flex-1 bg-[var(--line)]"/>or<span className="h-px flex-1 bg-[var(--line)]"/></div><button type="button" onClick={() => signIn("google", { callbackUrl: "/dashboard" })} className="btn-outline w-full">Continue with Google</button></>}
      <p className="mt-6 text-center text-[12px] text-[var(--muted)]">{signup ? "Already have an account?" : "New to Inkwell?"} <Link href={signup ? "/signin" : "/signup"} className="font-semibold text-[var(--terracotta)] underline-offset-4 hover:underline">{signup ? "Sign in" : "Create an account"}</Link></p>
    </section>
  </main>;
}
