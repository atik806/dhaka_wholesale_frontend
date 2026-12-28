"use client";

import { memo } from "react";
import { Banknote, ChevronDown, Headphones, Mail, MapPin, MessageCircle, MessageSquareWarning, ShieldCheck, Truck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCategoryTree, useWhatsAppNumbers } from "@/src/hooks/useApi";
import { WhatsAppIcon } from "@/src/components/layout/ChatButtons";
import { navCategories } from "@/src/lib/category-tree";
import { formatWhatsAppNumber, whatsAppLink } from "@/src/lib/whatsapp";
import { SiteLogo } from "@/src/components/brand/SiteLogo";
import { Reveal, Words } from "@/src/components/motion/Reveal";
import { Glint } from "@/src/components/motion/Glint";
import { SITE_MOTTO, SITE_NAME, MESSENGER_URL, SHOP_ADDRESS, SHOP_EMAIL } from "@/src/lib/constants";
import { OPEN_REPORT_EVENT } from "@/src/components/report/ReportButton";

const FACEBOOK_URL = "https://www.facebook.com/profile.php?id=61588527085764";

const reassurance = [
  { icon: Truck, title: "Nationwide delivery", detail: "All 64 districts of Bangladesh" },
  { icon: Banknote, title: "Cash on delivery", detail: "Pay when your parcel arrives" },
  { icon: ShieldCheck, title: "Genuine products", detail: "Sourced direct from suppliers" },
  { icon: Headphones, title: "Customer support", detail: "Every day, 10am – 8pm" },
];

const supportLinks = [
  { label: "Contact us", href: "/contact" },
  { label: "Shipping & returns", href: "/shipping-returns" },
  { label: "FAQ", href: "/faq" },
  { label: "Size guide", href: "/size-guide" },
];

const companyLinks = [
  { label: "About Dhaka Wholesale", href: "/about" },
  // Orders and their status are listed on the account page.
  { label: "Track your order", href: "/account" },
  { label: "Privacy policy", href: "/privacy-policy" },
  { label: "Terms of service", href: "/privacy-policy" },
];

const linkClass = "link-draw inline-block py-1 text-sm text-brand-fg/75 hover:text-accent";
const contactClass = "group flex min-h-8 items-center gap-2.5 text-sm text-brand-fg/85 transition-colors hover:text-accent";

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z" />
    </svg>
  );
}

/** A column on wide screens; a tap-to-open row on phones, which keeps the footer short there. */
function FooterLinks({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  const list = (
    <ul className="space-y-1.5">
      {links.map(({ label, href }) => (
        <li key={label}>
          <Link href={href} className={linkClass}>{label}</Link>
        </li>
      ))}
    </ul>
  );
  return (
    <>
      <details className="group border-b border-brand-fg/15 sm:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-[15px] font-semibold text-brand-fg [&::-webkit-details-marker]:hidden">
          {title}
          <ChevronDown aria-hidden="true" className="h-4 w-4 transition-transform duration-300 ease-soft group-open:rotate-180" />
        </summary>
        <div className="pb-4">{list}</div>
      </details>
      <nav aria-label={title} className="hidden sm:block">
        <p className="mb-3 text-[15px] font-semibold text-brand-fg">{title}</p>
        {list}
      </nav>
    </>
  );
}

export const Footer = memo(function Footer() {
  const { data: categoryTree = [] } = useCategoryTree();
  const { numbers: whatsAppNumbers } = useWhatsAppNumbers();
  // The home page already shows these promises right under the hero.
  const showReassurance = usePathname() !== "/";
  const shopLinks = [
    { label: "All products", href: "/shop" },
    ...navCategories(categoryTree).slice(0, 5).map((c) => ({ label: c.name, href: `/shop/${c.slug}` })),
  ];

  return (
    <footer className="velvet relative overflow-hidden text-brand-fg" style={{ "--light-x": "50%" } as React.CSSProperties}>
      {showReassurance && (
        <div className="border-b border-brand-fg/10">
          <ul className="container grid grid-cols-2 gap-x-6 gap-y-5 py-7 lg:grid-cols-4">
            {reassurance.map(({ icon: Icon, title, detail }, i) => (
              <Reveal as="li" key={title} delay={i * 80} className="flex items-start gap-3">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-accent" strokeWidth={1.75} aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold leading-tight">{title}</span>
                  <span className="mt-0.5 block text-xs leading-snug text-brand-fg/70">{detail}</span>
                </span>
              </Reveal>
            ))}
          </ul>
        </div>
      )}

      {/* The motto */}
      <div className="container py-14 text-center sm:py-20">
        <Reveal variant="words" className="relative mx-auto w-fit">
          <p lang="bn" className="font-serif text-[2rem] font-semibold leading-[1.45] text-accent sm:text-5xl sm:leading-[1.45] lg:text-6xl lg:leading-[1.45]">
            <Words>{SITE_MOTTO}</Words>
          </p>
          <Glint className="-right-4 top-1 sm:-right-8" size={24} />
          <Glint className="-left-4 bottom-2 sm:-left-8" size={16} delay={1300} />
        </Reveal>
      </div>

      <div className="container border-t border-brand-fg/10 pb-10 pt-10 sm:pb-14">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-3 lg:grid-cols-[1.7fr_1fr_1fr_1fr]">
          <div className="sm:col-span-3 lg:col-span-1">
            <SiteLogo variant="footer" showWordmark />
            <div className="mt-5 space-y-1.5">
              {whatsAppNumbers.map((entry) => (
                <a key={entry.number} href={whatsAppLink(entry.number)} target="_blank" rel="noopener noreferrer" className={contactClass}>
                  <WhatsAppIcon className="h-4 w-4 shrink-0 text-accent" />
                  <span>
                    <span className="sr-only">WhatsApp </span>
                    <span className="tabular">{formatWhatsAppNumber(entry.number)}</span>
                    {entry.label && <span className="text-brand-fg/70"> · {entry.label}</span>}
                  </span>
                </a>
              ))}
              <a href={`mailto:${SHOP_EMAIL}`} className={contactClass}>
                <Mail className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                {SHOP_EMAIL}
              </a>
              <p className="flex min-h-8 items-center gap-2.5 text-sm text-brand-fg/85">
                <MapPin className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                {SHOP_ADDRESS}, Bangladesh
              </p>
            </div>
            <p className="mt-6 text-sm text-brand-fg/75">New arrivals and offers go up on our Facebook page first.</p>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <a href={FACEBOOK_URL} target="_blank" rel="noopener noreferrer" className="sheen inline-flex h-11 items-center gap-2 rounded-md bg-accent px-5 text-sm font-semibold text-accent-fg transition-colors hover:bg-accent-hover">
                <FacebookIcon className="h-4 w-4" />
                Follow on Facebook
              </a>
              <a href={MESSENGER_URL} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-md border border-brand-fg/30 px-5 text-sm font-semibold transition-colors hover:border-accent hover:text-accent">
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Message us
              </a>
            </div>
          </div>
          <div className="contents max-sm:block">
            <FooterLinks title="Shop" links={shopLinks} />
            <FooterLinks title="Customer care" links={supportLinks} />
            <FooterLinks title="Company" links={companyLinks} />
          </div>
        </div>
      </div>

      <div className="border-t border-brand-fg/10">
        <div className="container flex flex-col items-center justify-between gap-3 py-5 text-xs text-brand-fg/70 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} {SITE_NAME}. All rights reserved.</p>
          <p className="flex items-center gap-1.5"><Banknote className="h-4 w-4 text-accent" aria-hidden="true" />Cash on delivery accepted</p>
          <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_REPORT_EVENT))} className="inline-flex min-h-8 items-center gap-1.5 transition-colors hover:text-accent">
            <MessageSquareWarning className="h-3.5 w-3.5" aria-hidden="true" />
            Report a problem with the website
          </button>
        </div>
      </div>
    </footer>
  );
});
