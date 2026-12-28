import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Frequently asked questions",
  description: "Answers about ordering, cash on delivery, delivery charges and times, returns and your account at Dhaka Wholesale.",
  alternates: { canonical: "/faq" },
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
