import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "XELVYQ AI — Think beyond",
  description: "XELVYQ AI — think, create and innovate with your next-generation AI workspace.",
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }] },
  openGraph: { title: "XELVYQ AI", description: "Think. Create. Innovate.", images: ["/xelvyq-ai-logo.svg"] },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
