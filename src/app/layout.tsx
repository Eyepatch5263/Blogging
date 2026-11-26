import type { Metadata } from "next";
import "./globals.css";
import Providers from "./providers";
import Header from "@/components/Header";

export const metadata: Metadata = {
  title: { default: "Inkwell — Stories worth your time", template: "%s | Inkwell" },
  description: "An independent home for thoughtful stories, curious readers and generous writers.",
  applicationName: "Inkwell",
  icons: { icon: "/inkwell-mark.svg" },
};

const themeInit = `try{var saved=localStorage.getItem("inkwell-theme");var dark=window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.dataset.theme=saved==="light"||saved==="dark"?saved:(dark?"dark":"light")}catch(e){document.documentElement.dataset.theme="light"}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: themeInit }}/></head>
    <body><Providers><Header/>{children}</Providers></body>
  </html>;
}
