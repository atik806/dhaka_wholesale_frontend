"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { LogOut, ChevronRight } from "lucide-react";
import Link from "next/link";
import { OrderStatus } from "@/src/components/account/OrderProgress";
import { DrawnCheck } from "@/src/components/motion/DrawnCheck";
import { Reveal, Words } from "@/src/components/motion/Reveal";
import Image from "@/src/components/ui/Image";
import { normalizeBdMobile } from "@/src/lib/checkout-validation";
import { useAuthStore, useAuthHydrated } from "@/src/store/useAuthStore";
import { updateProfile, fetchUserOrders, type AuthUser, type ShippingAddress, type UserOrder } from "@/src/lib/auth-api";
import { cn, formatPrice, formatDate, safeImage } from "@/src/lib/utils";
import { Breadcrumbs } from "@/src/components/ui/Breadcrumbs";
import { EmptyState } from "@/src/components/ui/EmptyState";
import { Button } from "@/src/components/ui/Button";
import { Input } from "@/src/components/ui/Input";
import { Skeleton } from "@/src/components/ui/Skeleton";

export default function AccountPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthHydrated();

  useEffect(() => {
    if (hydrated && !user) router.replace("/login?redirect=/account");
  }, [hydrated, user, router]);

  if (!hydrated || !user) {
    return (
      <div className="container min-h-[70vh] py-8" aria-label="Loading your account">
        <Skeleton className="mb-8 h-11 w-64" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-10"><Skeleton className="h-96 rounded-2xl" /><Skeleton className="h-96 rounded-2xl" /></div>
      </div>
    );
  }

  // Mounted once the saved user is known, so the forms start filled in.
  return <Account key={user.id} user={user} />;
}

function Account({ user }: { user: AuthUser }) {
  const router = useRouter();
  const logout = useAuthStore((s) => s.logout);
  const updateUser = useAuthStore((s) => s.updateUser);
  const [name, setName] = useState(user.name ?? "");
  const [phone, setPhone] = useState(user.phone ?? "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [addr, setAddr] = useState<ShippingAddress>(
    user.shipping_address ?? {
      firstName: "", lastName: "", email: "", phone: "",
      address: "", city: "", zipCode: "",
    }
  );
  const [addrSaving, setAddrSaving] = useState(false);
  const [addrMessage, setAddrMessage] = useState("");
  const [addrError, setAddrError] = useState("");
  const [orders, setOrders] = useState<UserOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");

  useEffect(() => {
    let active = true;
    fetchUserOrders()
      .then((data) => { if (active) { setOrders(data); setOrdersLoading(false); } })
      .catch((err) => { if (active) { setOrdersError(err instanceof Error ? err.message : "Failed to load orders"); setOrdersLoading(false); } });
    return () => { active = false; };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const updated = await updateProfile({ name, phone: phone || undefined });
      updateUser({ name: updated.name, phone: updated.phone, avatar_url: updated.avatar_url });
      setMessage("Saved");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (addr.phone && !normalizeBdMobile(addr.phone)) {
      setAddrError("Enter a valid mobile number, e.g. 01712345678");
      return;
    }
    setAddrSaving(true);
    setAddrMessage("");
    setAddrError("");
    try {
      // The API rejects empty strings, so blank fields are left out.
      const filled = Object.fromEntries(Object.entries(addr).filter(([, value]) => typeof value === "string" && value.trim())) as unknown as ShippingAddress;
      const updated = await updateProfile({ shipping_address: filled });
      updateUser({ shipping_address: updated.shipping_address });
      setAddrMessage("Saved. Checkout will fill this in for you.");
    } catch (err) {
      setAddrError(err instanceof Error ? err.message : "Failed to save address");
    } finally {
      setAddrSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  const firstName = user.name.trim().split(/\s+/)[0];
  const panel = "rounded-2xl bg-surface p-5 shadow-[0_0_0_1px_var(--line)] sm:p-6";
  const notice = (text: string, problem: boolean) => text && (
    <p role={problem ? "alert" : "status"} className={cn("enter flex items-center gap-2 text-sm font-medium", problem ? "text-danger" : "text-success")}>{!problem && <DrawnCheck />}{text}</p>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <div className="container py-5 pb-14 sm:py-8">
        <Breadcrumbs items={[{ label: "Account" }]} />
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-4xl font-semibold leading-tight text-fg sm:text-5xl"><Words now>{`Hello, ${firstName}`}</Words></h1>
            <p className="mt-1.5 break-all text-[15px] text-muted">{user.email}</p>
          </div>
          <Button variant="outline" onClick={handleLogout}><LogOut className="h-4 w-4" />Sign out</Button>
        </div>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-12">
          <section aria-labelledby="orders" className="min-w-0">
            <h2 id="orders" className="mb-4 text-2xl font-semibold text-fg">Your orders</h2>
            {ordersLoading ? (
              <div className="space-y-3" aria-label="Loading your orders">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>
            ) : ordersError ? (
              <EmptyState title="Your orders did not load" description="The connection dropped on the way. Please try again." actionLabel="Try again" onAction={() => window.location.reload()} />
            ) : orders.length === 0 ? (
              <EmptyState drawing="bag" title="No orders yet" description="Your first order will show up here, and you can follow it to your door." actionLabel="Start shopping" actionHref="/shop" />
            ) : (
              <ul className="space-y-3">
                {orders.map((order, i) => {
                  const lines = order.order_items ?? [];
                  const count = lines.reduce((sum, item) => sum + (item.quantity || 0), 0);
                  return (
                    <Reveal as="li" key={order.id} delay={Math.min(i, 6) * 55}>
                      <Link href={`/account/orders/${order.id}`} className="group flex items-center gap-4 rounded-2xl bg-surface p-4 shadow-[0_0_0_1px_var(--line)] transition-shadow duration-300 hover:shadow-[0_0_0_2px_var(--accent)] sm:gap-5 sm:p-5">
                        <span className="flex shrink-0">
                          {lines.slice(0, 3).map((item, k) => (
                            <span key={item.id} className={cn("relative h-20 w-16 overflow-hidden rounded-xl border-2 border-surface bg-surface-2", k > 0 && "-ml-10 max-sm:hidden")}>
                              <Image src={safeImage(item.product_image ? [item.product_image] : [])} alt="" fill sizes="64px" className="object-cover" />
                            </span>
                          ))}
                        </span>
                        <span className="min-w-0 flex-1">
                          <OrderStatus status={order.status} />
                          <span className="mt-1 line-clamp-1 text-base font-medium text-fg">{lines.map((item) => item.product_name).join(", ") || `Order #${order.id.slice(0, 8).toUpperCase()}`}</span>
                          <span className="tabular mt-0.5 block text-sm text-muted">{formatDate(order.created_at)}, {count} {count === 1 ? "piece" : "pieces"}</span>
                        </span>
                        <span className="tabular shrink-0 text-lg font-bold text-price">{formatPrice(order.total)}</span>
                        <ChevronRight className="h-5 w-5 shrink-0 text-muted transition-transform duration-300 ease-soft group-hover:translate-x-1 max-sm:hidden" aria-hidden="true" />
                      </Link>
                    </Reveal>
                  );
                })}
              </ul>
            )}
          </section>

          <div className="min-w-0 space-y-6">
            <form onSubmit={handleSaveAddress} className={panel}>
              <h2 className="text-xl font-semibold text-fg">Delivery address</h2>
              <p className="mb-5 mt-1 text-sm text-muted">Checkout fills this in for you.</p>
              <div className="space-y-4">
                <Input label="Name" value={[addr.firstName, addr.lastName].filter(Boolean).join(" ")} onChange={(e) => setAddr({ ...addr, firstName: e.target.value, lastName: "" })} autoComplete="name" />
                <Input label="Mobile number" type="tel" inputMode="tel" value={addr.phone || ""} onChange={(e) => setAddr({ ...addr, phone: e.target.value })} placeholder="01XXXXXXXXX" autoComplete="tel" />
                <Input label="Full address" value={addr.address || ""} onChange={(e) => setAddr({ ...addr, address: e.target.value })} placeholder="House/Road, Area, Thana, District" autoComplete="street-address" />
                {notice(addrMessage, false)}
                {notice(addrError, true)}
                <Button type="submit" loading={addrSaving} disabled={addrSaving} fullWidth>{addrSaving ? "Saving" : "Save address"}</Button>
              </div>
            </form>

            <form onSubmit={handleSave} className={panel}>
              <h2 className="mb-5 text-xl font-semibold text-fg">Your details</h2>
              <div className="space-y-4">
                <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} autoComplete="name" />
                <Input label="Phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" autoComplete="tel" />
                {notice(message, false)}
                {notice(error, true)}
                <Button type="submit" variant="outline" loading={saving} disabled={saving} fullWidth>{saving ? "Saving" : "Save details"}</Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
