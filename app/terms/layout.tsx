import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of service",
  description: "The terms for ordering from Dhaka Wholesale: prices, cash on delivery, delivery, cancellations and returns.",
  alternates: { canonical: "/terms" },
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
