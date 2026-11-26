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

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><Providers><Header />{children}</Providers></body></html>;
}
