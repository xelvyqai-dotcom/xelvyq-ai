import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About XELVYQ AI",
  description: "Learn about XELVYQ AI's mission to bring AI chat, research, writing and creative tools together in one accessible workspace.",
  alternates: { canonical: "/about" },
  openGraph: { title: "About XELVYQ AI", description: "The mission and vision behind the XELVYQ AI workspace.", url: "https://www.xelvyqai.live/about", type: "article" },
};

export default function AboutLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
