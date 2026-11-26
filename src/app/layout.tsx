import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import Providers from "./providers";
import Header from "@/components/Header";

const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Inkwell — A little space for good words", template: "%s | Inkwell" },
  description: "A little space for good words, thoughtful stories and generous writers.",
  applicationName: "Inkwell",
  icons: { icon: "/inkwell-mark.svg" },
};

const themeInit = `try{var saved=localStorage.getItem("inkwell-theme");var dark=window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.dataset.theme=saved==="light"||saved==="dark"?saved:(dark?"dark":"light")}catch(e){document.documentElement.dataset.theme="light"}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: themeInit }}/></head>
    <body className={`${playfair.variable} ${inter.variable}`}><Providers><Header/>{children}</Providers></body>
  </html>;
}
