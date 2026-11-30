import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Team dashboard", template: "%s | Showmark team" },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

/** The team's analytics. Every page here checks the `sm_admin` cookie on the server before reading anything. */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return children;
}
