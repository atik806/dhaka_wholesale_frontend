import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/privacy-policy" },
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
