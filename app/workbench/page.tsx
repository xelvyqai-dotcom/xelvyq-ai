import type { Metadata } from "next";
import XelvyqWorkbench from "../../components/xelvyq-workbench";

export const metadata: Metadata = {
  title: "XELVYQ Workspace | Plan, calculate and organize",
  description: "A focused workspace for students and businesses to organize information, calculate, plan projects and review data.",
  alternates: { canonical: "/workbench" },
};

export default function WorkbenchPage() {
  return <XelvyqWorkbench />;
}
