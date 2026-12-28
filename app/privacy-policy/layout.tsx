import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What information Dhaka Wholesale collects, how we use it and the choices you have.",
  alternates: { canonical: "/privacy-policy" },
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
