import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import Providers from "./providers";
import Header from "@/components/Header";

const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Inkwell — Stories worth your time", template: "%s | Inkwell" },
  description: "A little room to think. Ideas that stay with you, perspectives that make you think, and stories written by people who have something to say.",
  applicationName: "Inkwell",
  icons: { icon: "/inkwell-mark.svg" },
};

const themeInit = `var dark=false;try{dark=window.matchMedia("(prefers-color-scheme: dark)").matches}catch(e){}try{var saved=localStorage.getItem("inkwell-theme");document.documentElement.dataset.theme=saved==="light"||saved==="dark"?saved:(dark?"dark":"light")}catch(e){document.documentElement.dataset.theme=dark?"dark":"light"}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: themeInit }}/></head>
    <body className={`${playfair.variable} ${inter.variable}`}><Providers><Header/>{children}</Providers></body>
  </html>;
}
