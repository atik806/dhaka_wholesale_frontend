import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/shipping-returns" },
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
