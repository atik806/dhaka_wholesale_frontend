"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useSWRConfig } from "swr";
import { adminFetcher } from "@/src/lib/admin-api";
import { useToast } from "@/src/providers/ToastProvider";
import { useRealtimeInvalidate } from "@/src/hooks/useRealtimeInvalidate";
import {
  DEFAULT_PROMO,
  normalizePromoBanner,
  validatePromoBanner,
  type PromoBannerSettings,
} from "@/src/lib/promo-banner";
import { BannerSaleNotice } from "@/src/components/admin/BannerSaleNotice";
import { Field, LoadingRows, PageTitle, Panel, inputClass } from "@/src/components/admin/operations/shared";
import { SaveBar } from "@/src/components/admin/SaveBar";
import { WhatsAppNumbersSettings } from "@/src/components/admin/WhatsAppNumbersSettings";
import { PromoTicket } from "@/src/components/home/PromoBanner";

export default function SiteSettingsPage() {
  const { addToast } = useToast();
  const { mutate } = useSWRConfig();
  const [promo, setPromo] = useState<PromoBannerSettings>({ ...DEFAULT_PROMO });
  const [baseline, setBaseline] = useState<PromoBannerSettings | null>(null);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const editVersionRef = useRef(0);
  const dirtyRef = useRef(false);
  const savingRef = useRef(false);
  const dirty =
    baseline !== null && JSON.stringify(promo) !== JSON.stringify(baseline);

  const updatePromo = (updates: Partial<PromoBannerSettings>) => {
    editVersionRef.current += 1;
    dirtyRef.current = true;
    setPromo((current) => {
      const next = { ...current, ...updates };
      dirtyRef.current =
        baseline === null || JSON.stringify(next) !== JSON.stringify(baseline);
      return next;
    });
    setSaved(false);
    setSaveError("");
  };

  const loadSettings = useCallback(async () => {
    if (dirtyRef.current || savingRef.current) return;
    const version = editVersionRef.current;
    try {
      const res = await adminFetcher<{ promo_banner: PromoBannerSettings }>(
        "/site-settings",
      );
      if (
        version !== editVersionRef.current ||
        dirtyRef.current ||
        savingRef.current
      )
        return;
      const settings = normalizePromoBanner(res.data?.promo_banner);
      setPromo(settings);
      setBaseline(settings);
      setLoadError("");
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "The settings could not be loaded",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      await loadSettings();
    })();
  }, [loadSettings]);

  useRealtimeInvalidate({
    table: "site_settings",
    onInvalidate: loadSettings,
    enabled: baseline !== null && !dirty && !saving,
  });

  useEffect(
    () => () => {
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    },
    [],
  );

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingRef.current || baseline === null) return;
    const submitted = {
      ...promo,
      badge: promo.badge.trim(),
      title: promo.title.trim(),
      subtitle: promo.subtitle.trim(),
      button_text: promo.button_text.trim(),
      button_link: promo.button_link.trim(),
    };
    const error = validatePromoBanner(submitted);
    if (error) {
      setSaveError(error);
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setSaveError("");
    setSaved(false);
    if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    try {
      await adminFetcher("/site-settings", {
        method: "PUT",
        body: JSON.stringify({ promo_banner: submitted }),
      });
      setPromo(submitted);
      setBaseline(submitted);
      dirtyRef.current = false;
      setLoadError("");
      // Publish to the current SWR cache and notify other tabs after persistence.
      void mutate("/site-settings/promo_banner", submitted, {
        revalidate: false,
      });
      try {
        localStorage.setItem("dw:promo-banner-updated", String(Date.now()));
      } catch {
        /* Polling still refreshes other tabs. */
      }
      setSaved(true);
      savedTimerRef.current = setTimeout(() => setSaved(false), 3000);
      addToast("The banner is saved", "success");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "The banner was not saved";
      setSaveError(message);
      addToast(message, "error");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  if (loading) return <LoadingRows rows={3} className="h-40" />;

  return (
    <div className="max-w-4xl space-y-6">
      <PageTitle title="Site Settings" description="The homepage banner and the WhatsApp numbers in the shop." />
      <form onSubmit={handleSave}>
        <Panel title="Homepage banner" description="This is exactly how it looks on the homepage, only smaller.">
          {loadError && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
              <p>{loadError}</p>
              <button type="button" onClick={() => void loadSettings()} className="font-bold underline underline-offset-2">Try again</button>
            </div>
          )}
          {baseline && (
            <div inert className={`[zoom:.62] transition-opacity duration-300 max-sm:[zoom:.8] ${promo.enabled ? "" : "opacity-40 grayscale"}`}>
              <PromoTicket promo={{ ...promo, title: promo.title || "Your title" }} badge={promo.badge} />
            </div>
          )}
          {baseline && promo.enabled && <BannerSaleNotice link={promo.button_link} />}

          <fieldset disabled={saving || baseline === null} className="min-w-0 space-y-5 disabled:opacity-60">
            <div className="flex items-center justify-between gap-4 rounded-xl bg-surface-2 px-4 py-3">
              <span id="promo-visible-label" className="text-sm font-semibold text-fg">
                Show it in the shop
                <span className="block text-[13px] font-normal text-muted">{promo.enabled ? "It is switched on." : "It is switched off, so nobody sees it."}</span>
              </span>
              <button
                type="button"
                role="switch"
                aria-labelledby="promo-visible-label"
                aria-checked={promo.enabled}
                onClick={() => updatePromo({ enabled: !promo.enabled })}
                className={`relative h-8 w-14 shrink-0 rounded-full transition-colors duration-300 after:absolute after:-inset-2 ${promo.enabled ? "bg-success" : "bg-line-strong"}`}
              >
                <span className={`absolute left-1 top-1 h-6 w-6 rounded-full bg-surface shadow-sm transition-transform duration-300 ease-swing ${promo.enabled ? "translate-x-6" : ""}`} />
              </button>
            </div>

            <Field label="Title">
              <input id="promo-title" type="text" required={promo.enabled} maxLength={160} placeholder="Winter sale, 20% off" value={promo.title} onChange={(e) => updatePromo({ title: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Text under the title">
              <textarea id="promo-subtitle" maxLength={500} rows={2} value={promo.subtitle} onChange={(e) => updatePromo({ subtitle: e.target.value })} className={inputClass} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-3">
              <Field label="Small line above the button">
                <input id="promo-badge" type="text" maxLength={80} placeholder="Until Friday" value={promo.badge} onChange={(e) => updatePromo({ badge: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Button text">
                <input id="promo-button-text" type="text" required={promo.enabled} maxLength={60} placeholder="Shop the sale" value={promo.button_text} onChange={(e) => updatePromo({ button_text: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Button link">
                <input id="promo-button-link" type="text" required maxLength={2048} placeholder="/shop" value={promo.button_link} onChange={(e) => updatePromo({ button_link: e.target.value })} className={inputClass} />
              </Field>
            </div>
          </fieldset>

          {saveError && <p role="alert" className="enter rounded-lg bg-danger-soft px-4 py-3 text-sm font-medium text-danger">{saveError}</p>}
          <SaveBar
            label="Save banner"
            type="submit"
            dirty={dirty}
            saving={saving}
            saved={saved}
            disabled={saving || baseline === null || !dirty}
            onDiscard={() => {
              if (!baseline) return;
              editVersionRef.current += 1;
              dirtyRef.current = false;
              setPromo({ ...baseline });
              setSaveError("");
              setSaved(false);
            }}
          />
        </Panel>
      </form>
      <WhatsAppNumbersSettings />
    </div>
  );
}
