import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Contact Dhaka Wholesale by phone, WhatsApp, Messenger or email about products, orders and bulk prices.",
  alternates: { canonical: "/contact" },
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
