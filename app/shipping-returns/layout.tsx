import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shipping and returns",
  description: "Delivery charges and times inside and outside Dhaka, and how returns and exchanges work at Dhaka Wholesale.",
  alternates: { canonical: "/shipping-returns" },
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
