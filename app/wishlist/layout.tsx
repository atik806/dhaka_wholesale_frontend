import type { Metadata } from "next";

export const metadata: Metadata = { title: "Your wishlist" };

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
