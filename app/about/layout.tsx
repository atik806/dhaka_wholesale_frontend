import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About us",
  description: "Dhaka Wholesale was started by two friends to sell quality accessories online at wholesale prices, with cash on delivery across Bangladesh.",
  alternates: { canonical: "/about" },
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
