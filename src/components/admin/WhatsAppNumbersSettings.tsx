"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import { useSWRConfig } from "swr";
import { adminFetcher } from "@/src/lib/admin-api";
import { useToast } from "@/src/providers/ToastProvider";
import { WhatsAppIcon } from "@/src/components/layout/WhatsAppButton";
import { WHATSAPP_UPDATED_KEY } from "@/src/hooks/useApi";
import {
  MAX_WHATSAPP_NUMBERS,
  WHATSAPP_LABEL_MAX,
  formatWhatsAppNumber,
  normalizeWhatsAppNumber,
  normalizeWhatsAppSettings,
  type WhatsAppSettings,
} from "@/src/lib/whatsapp";

/** One editable row; `id` keeps React keys stable while numbers are typed. */
interface Row {
  id: number;
  label: string;
  number: string;
}

let nextRowId = 1;
const toRows = (settings: WhatsAppSettings): Row[] =>
  settings.numbers.map((entry) => ({
    id: nextRowId++,
    label: entry.label,
    // Show numbers the way people write them (+880 1712 345678).
    number: formatWhatsAppNumber(entry.number),
  }));
const snapshot = (rows: Row[]) =>
  JSON.stringify(rows.map(({ label, number }) => ({ label, number })));

/** Per-row problem, or null when the row is fine. */
function rowError(row: Row, rows: Row[]): string | null {
  if (!row.number.trim()) return "Enter a number";
  const normalized = normalizeWhatsAppNumber(row.number);
  if (!normalized) return "Not a valid number. Use e.g. 01712345678 or +8801712345678";
  const duplicate = rows.some(
    (other) =>
      other.id < row.id && normalizeWhatsAppNumber(other.number) === normalized,
  );
  return duplicate ? "This number is already in the list" : null;
}

/**
 * Site Settings section for the WhatsApp numbers shown on the storefront
 * (floating chat button, footer and contact page). Saved separately from the
 * promo banner so each section has its own Save button.
 */
export function WhatsAppNumbersSettings() {
  const { addToast } = useToast();
  const { mutate } = useSWRConfig();
  const [rows, setRows] = useState<Row[]>([]);
  const [baseline, setBaseline] = useState<string | null>(null);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const focusRowRef = useRef<number | null>(null);

  const dirty = baseline !== null && snapshot(rows) !== baseline;
  const errors = rows.map((row) => rowError(row, rows));
  const hasErrors = errors.some(Boolean);

  const load = useCallback(async () => {
    try {
      const res = await adminFetcher<{ whatsapp_numbers?: unknown }>("/site-settings");
      const loaded = toRows(normalizeWhatsAppSettings(res.data?.whatsapp_numbers));
      setRows(loaded);
      setBaseline(snapshot(loaded));
      setLoadError("");
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load WhatsApp numbers");
    }
  }, []);

  useEffect(() => {
    (async () => {
      await load();
    })();
  }, [load]);

  // Focus the number field of a row that was just added.
  useEffect(() => {
    if (focusRowRef.current === null) return;
    document.getElementById(`whatsapp-number-${focusRowRef.current}`)?.focus();
    focusRowRef.current = null;
  }, [rows]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const updateRow = (id: number, updates: Partial<Row>) => {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...updates } : row)));
    setSaveError("");
  };

  const addRow = () => {
    if (rows.length >= MAX_WHATSAPP_NUMBERS) return;
    const id = nextRowId++;
    focusRowRef.current = id;
    setRows((current) => [...current, { id, label: "", number: "" }]);
    setSaveError("");
  };

  const removeRow = (id: number) => {
    setRows((current) => current.filter((row) => row.id !== id));
    setSaveError("");
  };

  async function handleSave() {
    if (saving || baseline === null) return;
    if (hasErrors) {
      setShowErrors(true);
      setSaveError("Fix the highlighted numbers before saving.");
      return;
    }
    const value: WhatsAppSettings = {
      numbers: rows.map((row) => ({
        label: row.label.trim(),
        number: normalizeWhatsAppNumber(row.number)!,
      })),
    };
    setSaving(true);
    setSaveError("");
    try {
      await adminFetcher("/site-settings", {
        method: "PUT",
        body: JSON.stringify({ whatsapp_numbers: value }),
      });
      const saved = toRows(value);
      setRows(saved);
      setBaseline(snapshot(saved));
      setShowErrors(false);
      void mutate("/site-settings/whatsapp_numbers", value, { revalidate: false });
      try {
        localStorage.setItem(WHATSAPP_UPDATED_KEY, String(Date.now()));
      } catch {
        /* Other tabs pick it up on focus instead. */
      }
      addToast(
        value.numbers.length === 0
          ? "WhatsApp numbers removed from the store"
          : "WhatsApp numbers saved",
        "success",
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to save WhatsApp numbers";
      setSaveError(message);
      addToast(message, "error");
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full px-4 py-2.5 rounded-xl border bg-surface-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent";

  return (
    <section className="max-w-2xl space-y-4">
      <fieldset
        disabled={saving || baseline === null}
        className="min-w-0 bg-surface rounded-2xl border border-line p-4 sm:p-6 space-y-5 disabled:opacity-60"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#25d366]/10 flex items-center justify-center">
            <WhatsAppIcon className="w-5 h-5 text-[#25d366]" />
          </div>
          <div>
            <h2 className="font-semibold">WhatsApp Numbers</h2>
            <p className="text-xs text-muted">
              Shown on the chat button, footer and contact page. Remove them all to hide WhatsApp.
            </p>
          </div>
        </div>

        {loadError && (
          <div role="alert" className="rounded-xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger">
            <p>{loadError}</p>
            <button type="button" onClick={() => void load()} className="mt-2 font-semibold underline">
              Retry loading numbers
            </button>
          </div>
        )}

        {baseline === null && !loadError ? (
          <div className="flex justify-center py-6">
            <Loader2 className="w-5 h-5 animate-spin text-link" />
          </div>
        ) : rows.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">
            No WhatsApp numbers yet. Shoppers won&apos;t see a WhatsApp button until you add one.
          </p>
        ) : (
          <ul className="space-y-3">
            {rows.map((row, index) => {
              // Flag a row once a full number is typed, or after a save attempt.
              const visibleError =
                showErrors || row.number.replace(/\D/g, "").length >= 11 ? errors[index] : null;
              return (
                <li key={row.id} className="rounded-xl border border-line p-3 sm:p-4">
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.3fr_auto] gap-3 sm:items-start">
                    <div>
                      <label htmlFor={`whatsapp-label-${row.id}`} className="block text-xs font-medium mb-1">
                        Label <span className="text-muted font-normal">(optional)</span>
                      </label>
                      <input
                        id={`whatsapp-label-${row.id}`}
                        type="text"
                        maxLength={WHATSAPP_LABEL_MAX}
                        value={row.label}
                        onChange={(e) => updateRow(row.id, { label: e.target.value })}
                        placeholder="e.g. Orders"
                        className={`${inputClass} border-line`}
                      />
                    </div>
                    <div>
                      <label htmlFor={`whatsapp-number-${row.id}`} className="block text-xs font-medium mb-1">
                        WhatsApp number
                      </label>
                      <input
                        id={`whatsapp-number-${row.id}`}
                        type="tel"
                        inputMode="tel"
                        maxLength={32}
                        value={row.number}
                        onChange={(e) => updateRow(row.id, { number: e.target.value })}
                        placeholder="e.g. 01712345678"
                        aria-invalid={visibleError ? true : undefined}
                        aria-describedby={visibleError ? `whatsapp-error-${row.id}` : undefined}
                        className={`${inputClass} tabular ${visibleError ? "border-danger" : "border-line"}`}
                      />
                      {visibleError && (
                        <p id={`whatsapp-error-${row.id}`} className="mt-1 text-xs text-danger">
                          {visibleError}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeRow(row.id)}
                      aria-label={`Remove ${row.label || row.number || "this number"}`}
                      className="inline-flex items-center justify-center gap-1.5 h-10 px-3 rounded-xl text-sm text-danger hover:bg-danger-soft sm:mt-5"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span className="sm:sr-only">Remove</span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {baseline !== null && (
          <button
            type="button"
            onClick={addRow}
            disabled={rows.length >= MAX_WHATSAPP_NUMBERS}
            className="inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2 text-sm font-medium hover:bg-surface-2 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {rows.length >= MAX_WHATSAPP_NUMBERS
              ? `Maximum ${MAX_WHATSAPP_NUMBERS} numbers`
              : "Add number"}
          </button>
        )}
      </fieldset>

      {saveError && (
        <p role="alert" className="rounded-xl bg-danger-soft p-4 text-sm text-danger">
          {saveError}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving || baseline === null || !dirty}
          className="inline-flex items-center gap-2 bg-accent text-accent-fg px-6 py-2.5 rounded-xl font-medium text-sm hover:bg-accent-hover transition-colors disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? "Saving..." : "Save WhatsApp Numbers"}
        </button>
        {dirty && !saving && (
          <>
            <span className="text-sm text-muted">Unsaved changes</span>
            <button
              type="button"
              onClick={() => {
                if (baseline === null) return;
                const restored = (JSON.parse(baseline) as { label: string; number: string }[]).map(
                  (entry) => ({ ...entry, id: nextRowId++ }),
                );
                setRows(restored);
                setShowErrors(false);
                setSaveError("");
              }}
              className="text-sm text-muted underline underline-offset-4"
            >
              Discard changes
            </button>
          </>
        )}
      </div>
    </section>
  );
}
