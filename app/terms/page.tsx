import Link from "next/link";
import { InfoRow, PageHeader } from "@/src/components/ui/PageHeader";
import { DELIVERY_CHARGES, DELIVERY_TIMES, SHOP_EMAIL, SITE_NAME } from "@/src/lib/constants";

const link = "font-semibold text-link underline underline-offset-4";

// These restate the policies on the shipping, FAQ and privacy pages. Change them together.
const sections: { title: string; content: React.ReactNode }[] = [
  { title: "About these terms", content: `These terms apply when you use this website or order from ${SITE_NAME}. By placing an order or creating an account, you agree to them.` },
  { title: "Orders", content: "You can order as a guest or with an account. After you order, we may call you to confirm the items and the delivery address before we send the parcel. If an item turns out to be unavailable, we will let you know." },
  { title: "Prices and offers", content: "Prices are in Bangladeshi taka (৳). The total, including delivery, is shown before you place the order. Sale prices and coupons apply only during the dates of the offer." },
  { title: "Payment", content: "We accept cash on delivery only. You pay the delivery agent when the parcel arrives, and no advance payment is required." },
  { title: "Delivery", content: `We deliver to all districts of Bangladesh. Delivery costs ৳${DELIVERY_CHARGES.inside_dhaka} inside Dhaka and usually takes ${DELIVERY_TIMES.inside_dhaka}. Outside Dhaka it costs ৳${DELIVERY_CHARGES.outside_dhaka} and usually takes ${DELIVERY_TIMES.outside_dhaka}.` },
  { title: "Cancelling an order", content: "You can cancel a pending order from your account. Once an order is confirmed or shipped it can no longer be changed online, so please contact us if you need help." },
  { title: "Returns and refunds", content: <>We accept returns within 7 days of delivery for defective or incorrect items. The details are on the <Link href="/shipping-returns" className={link}>shipping and returns</Link> page.</> },
  { title: "Your account", content: "Please give correct contact and address details, and keep your password private." },
  { title: "Your information", content: <>Our <Link href="/privacy-policy" className={link}>privacy policy</Link> explains what we collect and how we use it.</> },
  { title: "Contact", content: <>Questions about these terms? Write to <a href={`mailto:${SHOP_EMAIL}`} className={link}>{SHOP_EMAIL}</a> or use the <Link href="/contact" className={link}>contact page</Link>.</> },
];

export default function TermsPage() {
  return (
    <div className="bg-canvas pb-16">
      <PageHeader title="Terms of service" crumb="Terms of Service">Last updated: December 2026</PageHeader>
      <div className="container max-w-5xl pt-9">
        {sections.map(({ title, content }) => <InfoRow key={title} title={title}>{content}</InfoRow>)}
      </div>
    </div>
  );
}
