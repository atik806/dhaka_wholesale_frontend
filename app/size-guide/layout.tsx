import type { Metadata } from "next";

// Clothing and shoe sizes, which the shop does not sell now: not linked, and
// kept out of search results until it does.
export const metadata: Metadata = {
  title: "Size guide",
  alternates: { canonical: "/size-guide" },
  robots: { index: false },
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
