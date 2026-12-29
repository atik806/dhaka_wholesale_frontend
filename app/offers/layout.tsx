import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Offers",
  description: "Current sales and combo deals at Dhaka Wholesale, with cash on delivery across Bangladesh.",
  alternates: { canonical: "/offers" },
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
