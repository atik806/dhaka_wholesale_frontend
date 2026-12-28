"use client";

import { useState } from "react";
import { Mail, Phone, MapPin, Clock } from "lucide-react";
import { DrawnCheck } from "@/src/components/motion/DrawnCheck";
import { PageHeader } from "@/src/components/ui/PageHeader";
import { Button } from "@/src/components/ui/Button";
import { Input } from "@/src/components/ui/Input";
import { Textarea } from "@/src/components/ui/Field";
import { API_BASE, SHOP_ADDRESS, SHOP_EMAIL, SHOP_PHONE } from "@/src/lib/constants";
import { useWhatsAppNumbers } from "@/src/hooks/useApi";
import { WhatsAppIcon } from "@/src/components/layout/ChatButtons";
import { formatWhatsAppNumber, whatsAppLink } from "@/src/lib/whatsapp";

const hours = [
  "Messenger chat: 24/7",
  "Phone, Sun – Thu: 9:00 AM – 7:00 PM",
  "Phone, Fri – Sat: 10:00 AM – 5:00 PM",
];

export default function ContactPage() {
  const [form, setForm] = useState({ first_name: "", last_name: "", email: "", subject: "", message: "" });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const { numbers: whatsAppNumbers } = useWhatsAppNumbers();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to send message");
      setSuccess(true);
      setForm({ first_name: "", last_name: "", email: "", subject: "", message: "" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send message");
    } finally {
      setLoading(false);
    }
  };

  const row = "flex gap-4 py-5";
  const mark = "mt-0.5 h-6 w-6 shrink-0 text-accent-text";

  return (
    <div className="bg-canvas pb-16">
      <PageHeader title="Talk to us" crumb="Contact">Questions about a product, an order or a bulk price. A real person answers.</PageHeader>

      <div className="container grid gap-10 pt-9 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-16">
        <section aria-label="Send a message" className="rounded-2xl bg-surface p-5 shadow-[0_0_0_1px_var(--line)] sm:p-8">
          {success ? (
            <div role="status" className="flex flex-col items-center px-4 py-14 text-center">
              <span className="pop flex h-20 w-20 items-center justify-center rounded-full bg-success-soft text-success"><DrawnCheck className="h-10 w-10" /></span>
              <h2 className="enter mt-6 text-3xl font-semibold text-fg" style={{ "--d": "120ms" } as React.CSSProperties}>Your message is with us</h2>
              <p className="enter mt-2 max-w-sm text-base text-muted" style={{ "--d": "180ms" } as React.CSSProperties}>We usually answer within one business day.</p>
              <Button variant="outline" className="mt-7" onClick={() => setSuccess(false)}>Send another</Button>
            </div>
          ) : (
            <form className="space-y-5" onSubmit={handleSubmit}>
              <h2 className="text-2xl font-semibold text-fg">Send a message</h2>
              <div className="grid gap-5 sm:grid-cols-2">
                <Input label="First name" name="first_name" value={form.first_name} onChange={handleChange} required autoComplete="given-name" />
                <Input label="Last name" name="last_name" value={form.last_name} onChange={handleChange} required autoComplete="family-name" />
              </div>
              <Input label="Email" type="email" name="email" value={form.email} onChange={handleChange} placeholder="you@example.com" required autoComplete="email" />
              <Input label="Subject" name="subject" value={form.subject} onChange={handleChange} placeholder="e.g. Question about my order" required />
              <Textarea label="Message" rows={5} name="message" value={form.message} onChange={handleChange} required />
              {error && <p role="alert" className="enter rounded-lg bg-danger-soft px-4 py-3 text-sm font-medium text-danger">{error}</p>}
              <Button type="submit" size="lg" loading={loading} disabled={loading} className="sheen w-full sm:w-auto">{loading ? "Sending" : "Send message"}</Button>
            </form>
          )}
        </section>

        <section aria-label="Contact details">
          <h2 className="mb-2 text-2xl font-semibold text-fg">Or reach us directly</h2>
          <ul className="divide-y divide-line text-base text-fg">
            {whatsAppNumbers.map((entry) => (
              <li key={entry.number}>
                <a href={whatsAppLink(entry.number)} target="_blank" rel="noopener noreferrer" className={`${row} group`}>
                  <WhatsAppIcon className="mt-0.5 h-6 w-6 shrink-0 text-[#1a9e4b]" />
                  <span><span className="block font-semibold">WhatsApp{entry.label && `, ${entry.label}`}</span><span className="link-draw tabular pb-0.5 text-muted">{formatWhatsAppNumber(entry.number)}</span></span>
                </a>
              </li>
            ))}
            <li><a href={`tel:${SHOP_PHONE}`} className={`${row} group`}><Phone className={mark} strokeWidth={1.8} /><span><span className="block font-semibold">Phone</span><span className="link-draw tabular pb-0.5 text-muted">{SHOP_PHONE}</span></span></a></li>
            <li><a href={`mailto:${SHOP_EMAIL}`} className={`${row} group`}><Mail className={mark} strokeWidth={1.8} /><span className="min-w-0"><span className="block font-semibold">Email</span><span className="link-draw break-all pb-0.5 text-muted">{SHOP_EMAIL}</span></span></a></li>
            <li className={row}><MapPin className={mark} strokeWidth={1.8} /><span><span className="block font-semibold">Office</span><span className="text-muted">{SHOP_ADDRESS}, Bangladesh</span></span></li>
            <li className={row}><Clock className={mark} strokeWidth={1.8} /><span><span className="block font-semibold">Hours</span>{hours.map((line) => <span key={line} className="tabular block text-muted">{line}</span>)}</span></li>
          </ul>
        </section>
      </div>
    </div>
  );
}
