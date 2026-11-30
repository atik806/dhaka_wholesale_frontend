import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/offers" },
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
