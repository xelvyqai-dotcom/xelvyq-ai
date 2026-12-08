import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "XELVYQ AI — Think beyond",
  description: "A focused AI workspace for ideas, research, writing and building.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
