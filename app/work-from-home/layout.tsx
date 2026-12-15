import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Remote Work Marketplace | Coming Soon",
  description: "Discover the planned XELVYQ AI remote-work marketplace for transparent role details and verified employers. The marketplace is not open yet.",
  alternates: { canonical: "/work-from-home" },
  openGraph: { title: "XELVYQ AI Remote Work | Coming Soon", description: "A remote-work marketplace in development, with no current vacancies or job offers.", url: "https://www.xelvyqai.live/work-from-home", type: "website" },
};

export default function WorkFromHomeLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
