"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useSWRConfig } from "swr";
import { adminFetcher } from "@/src/lib/admin-api";
import { useToast } from "@/src/providers/ToastProvider";
import { ErrorMessage, Field, LoadingRows, Panel, inputClass } from "@/src/components/admin/operations/shared";
import { SaveBar } from "@/src/components/admin/SaveBar";
import { Button } from "@/src/components/ui/Button";
import { WhatsAppIcon } from "@/src/components/layout/ChatButtons";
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
  if (!normalized) return "This number is not right. Write it like 01712345678.";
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
      setLoadError(err instanceof Error ? err.message : "The numbers could not be loaded");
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
      setSaveError("One of the numbers needs a look first.");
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
      const message = err instanceof Error ? err.message : "The numbers were not saved";
      setSaveError(message);
      addToast(message, "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Panel title="WhatsApp numbers" description="Used by the chat button, the footer and the contact page. Remove them all to hide WhatsApp.">
      {loadError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
          <p>{loadError}</p>
          <button type="button" onClick={() => void load()} className="font-bold underline underline-offset-2">Try again</button>
        </div>
      )}
      <fieldset disabled={saving || baseline === null} className="min-w-0 space-y-4 disabled:opacity-60">
        {baseline === null && !loadError ? (
          <LoadingRows rows={2} />
        ) : rows.length === 0 ? (
          <p className="rounded-xl bg-surface-2 px-4 py-6 text-center text-sm text-muted">No numbers, so shoppers do not see a WhatsApp button.</p>
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((row, index) => {
              // Flag a row once a full number is typed, or after a save attempt.
              const visibleError =
                showErrors || row.number.replace(/\D/g, "").length >= 11 ? errors[index] : null;
              return (
                <li key={row.id} className="enter grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-3 py-4 [animation-duration:.4s] first:pt-0 sm:grid-cols-[auto_minmax(0,1fr)_minmax(0,1.4fr)_auto]">
                  <span aria-hidden="true" className="mt-6 flex h-11 w-11 items-center justify-center rounded-full bg-success-soft text-success max-sm:row-span-2"><WhatsAppIcon className="h-5 w-5" /></span>
                  <Field label="Name, optional">
                    <input type="text" maxLength={WHATSAPP_LABEL_MAX} value={row.label} onChange={(e) => updateRow(row.id, { label: e.target.value })} placeholder="Orders" className={inputClass} />
                  </Field>
                  <div className="space-y-1.5 max-sm:col-start-2 max-sm:row-start-2">
                    <label htmlFor={`whatsapp-number-${row.id}`} className="block text-[13px] font-semibold text-fg">WhatsApp number</label>
                    <input
                      id={`whatsapp-number-${row.id}`}
                      type="tel"
                      inputMode="tel"
                      maxLength={32}
                      value={row.number}
                      onChange={(e) => updateRow(row.id, { number: e.target.value })}
                      placeholder="01712345678"
                      aria-invalid={visibleError ? true : undefined}
                      aria-describedby={visibleError ? `whatsapp-error-${row.id}` : undefined}
                      className={`${inputClass} tabular`}
                    />
                    {visibleError && <p id={`whatsapp-error-${row.id}`} className="text-[13px] font-medium text-danger">{visibleError}</p>}
                  </div>
                  <button type="button" onClick={() => removeRow(row.id)} aria-label={`Remove ${row.label || row.number || "this number"}`} className="mt-6 flex h-11 w-11 items-center justify-center rounded-full text-muted transition-colors hover:bg-danger-soft hover:text-danger max-sm:col-start-3 max-sm:row-start-1">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {baseline !== null && (
          <Button variant="outline" onClick={addRow} disabled={rows.length >= MAX_WHATSAPP_NUMBERS}>
            <Plus className="h-4 w-4" />
            {rows.length >= MAX_WHATSAPP_NUMBERS ? `${MAX_WHATSAPP_NUMBERS} is the most you can add` : "Add number"}
          </Button>
        )}
      </fieldset>
      <ErrorMessage message={saveError} />
      <SaveBar
        label="Save numbers"
        dirty={dirty}
        saving={saving}
        disabled={saving || baseline === null || !dirty}
        onSave={() => void handleSave()}
        onDiscard={() => {
          if (baseline === null) return;
          const restored = (JSON.parse(baseline) as { label: string; number: string }[]).map(
            (entry) => ({ ...entry, id: nextRowId++ }),
          );
          setRows(restored);
          setShowErrors(false);
          setSaveError("");
        }}
      />
    </Panel>
  );
}
