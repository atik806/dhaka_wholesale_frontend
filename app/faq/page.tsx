"use client";

import { useState, useMemo } from "react";
import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { AskOnWhatsApp } from "@/src/components/layout/ChatButtons";
import { EmptyState } from "@/src/components/ui/EmptyState";
import { Input } from "@/src/components/ui/Input";
import { PageHeader } from "@/src/components/ui/PageHeader";
import { DELIVERY_TIMES } from "@/src/lib/constants";
import { cn } from "@/src/lib/utils";

const faqData = [
  {
    category: "Orders",
    questions: [
      { q: "How do I place an order?", a: "Browse the shop, add items to your cart, and checkout. Sign in or create an account so you can track the order from My Account." },
      { q: "Can I modify or cancel my order?", a: "Pending orders can be cancelled from your account order history. Once an order is confirmed or shipped, changes are no longer possible — contact support if you need help." },
      { q: "How will I know my order is confirmed?", a: "After you place a COD order, you'll see it in My Account → Order History. We may also call to confirm delivery details before dispatch." },
    ],
  },
  {
    category: "Payment",
    questions: [
      { q: "What payment methods do you accept?", a: "Right now we accept Cash on Delivery (COD) only. You pay when your order arrives. Online payments (cards, bKash, Nagad, PayPal) are not available yet." },
      { q: "Is Cash on Delivery safe?", a: "Yes. COD is our only payment method today — inspect goods at your door before paying. No advance payment is required." },
      { q: "Do you offer installment payments?", a: "No. We do not offer installments at this time." },
    ],
  },
  {
    category: "Shipping",
    questions: [
      { q: "How much is delivery?", a: "Inside Dhaka: ৳80. Outside Dhaka: ৳120. Rates are calculated at checkout based on your delivery zone." },
      { q: "How long does shipping take?", a: `Inside Dhaka: usually ${DELIVERY_TIMES.inside_dhaka}. Outside Dhaka: usually ${DELIVERY_TIMES.outside_dhaka}. Orders are typically dispatched within 1–2 business days.` },
      { q: "How can I track my order?", a: "Sign in and open My Account to see live order status (pending, confirmed, shipped, delivered). You can also contact support with your order details." },
    ],
  },
  {
    category: "Returns",
    questions: [
      { q: "What is your return policy?", a: "We accept returns within 7 days of delivery for defective or incorrect items. Contact support with your order number to start a return." },
      { q: "How do refunds work for COD?", a: "For approved returns on COD orders, we arrange a refund or replacement after we receive and verify the item — usually within 3–5 business days." },
      { q: "Can I exchange an item?", a: "Yes — exchanges are available for defective or wrong items. Contact support to arrange a free exchange." },
    ],
  },
  {
    category: "Account",
    questions: [
      { q: "How do I create an account?", a: "Tap Account (or go to Register), then continue with Google or email. Your account lets you save an address and track every COD order." },
      { q: "I forgot my password, what should I do?", a: "On the login screen, open the email form and tap Forgot password. We'll email a secure reset link." },
      { q: "How do I update my profile?", a: "Sign in → My Account to update your name, phone, shipping address, and view order history." },
    ],
  },
];

export default function FAQPage() {
  const [search, setSearch] = useState("");
  const [openIndex, setOpenIndex] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return faqData;
    return faqData
      .map((cat) => ({
        ...cat,
        questions: cat.questions.filter(
          (item) =>
            item.q.toLowerCase().includes(q) ||
            item.a.toLowerCase().includes(q)
        ),
      }))
      .filter((cat) => cat.questions.length > 0);
  }, [search]);

  const totalDisplayed = filtered.reduce((sum, cat) => sum + cat.questions.length, 0);

  return (
    <div className="bg-canvas pb-16">
      <PageHeader title="Frequently asked questions" crumb="FAQ">Ordering, delivery, returns and your account.</PageHeader>

      <div className="container pt-8 sm:pt-10">
        <div className="max-w-xl">
          <Input type="search" aria-label="Search the questions" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search, for example: delivery" leadingIcon={<Search className="h-[18px] w-[18px]" />} className="h-13! rounded-full! pl-11! text-base!" />
        </div>

        {totalDisplayed === 0 ? (
          <EmptyState drawing="search" title="No matching questions" description={`We found nothing for “${search.trim()}”. Contact us and we will be glad to help.`} actionLabel="Contact us" actionHref="/contact" />
        ) : (
          <div className="mt-6 sm:mt-10">
            {filtered.map((category) => (
              <section key={category.category} aria-label={category.category} className="grid gap-x-10 border-t border-line py-7 first:border-t-0 sm:py-9 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
                <h2 className="mb-2 text-2xl font-semibold text-fg md:sticky md:top-36 md:self-start sm:text-3xl">{category.category}</h2>
                <div className="divide-y divide-line">
                  {category.questions.map((item) => {
                    const key = `${category.category}-${item.q}`;
                    // Search results open by themselves.
                    const isOpen = openIndex[key] ?? Boolean(search.trim());
                    return (
                      <div key={key}>
                        <h3>
                          <button type="button" onClick={() => setOpenIndex((prev) => ({ ...prev, [key]: !isOpen }))} aria-expanded={isOpen} aria-controls={`faq-panel-${key}`} id={`faq-trigger-${key}`} className="group flex w-full items-center justify-between gap-4 py-4 text-left">
                            <span className="font-sans text-base font-semibold leading-snug tracking-normal text-fg transition-colors group-hover:text-link sm:text-lg">{item.q}</span>
                            <span aria-hidden="true" className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition duration-400 ease-soft", isOpen ? "rotate-45 bg-accent text-accent-fg" : "bg-surface-2 text-fg group-hover:bg-surface-3")}>
                              <Plus className="h-[18px] w-[18px]" />
                            </span>
                          </button>
                        </h3>
                        <div id={`faq-panel-${key}`} role="region" aria-labelledby={`faq-trigger-${key}`} inert={!isOpen} className={cn("grid transition-[grid-template-rows,opacity] duration-400 ease-soft", isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
                          <div className="overflow-hidden"><p className="max-w-[64ch] pb-6 pr-12 text-base leading-[1.7] text-muted">{item.a}</p></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line pt-8">
              <p className="text-lg font-semibold text-fg">Still have a question?</p>
              <AskOnWhatsApp>Chat with us</AskOnWhatsApp>
              <Link href="/contact" className="link-draw pb-0.5 text-[15px] font-semibold text-link">Send a message</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
