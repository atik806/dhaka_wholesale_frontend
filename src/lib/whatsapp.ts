/**
 * WhatsApp support numbers, managed by admins in Site Settings and stored in
 * the `whatsapp_numbers` site setting. The backend validates and normalises
 * every number (src/modules/site-settings/whatsapp-numbers.schema.ts); the
 * helpers here mirror those rules so the admin form can flag mistakes before
 * saving.
 */

export const MAX_WHATSAPP_NUMBERS = 10;
export const WHATSAPP_LABEL_MAX = 40;

export interface WhatsAppNumber {
  /** Optional name shown next to the number, e.g. "Sales" or "Orders". */
  label: string;
  /** Digits only, with country code and no `+` — the form wa.me expects. */
  number: string;
}

export interface WhatsAppSettings {
  numbers: WhatsAppNumber[];
}

/**
 * Normalise a number to digits-only international form. Bangladeshi local
 * numbers (01XXXXXXXXX) get the 880 country code. Returns null when the input
 * is not a plausible phone number.
 */
export function normalizeWhatsAppNumber(input: string): string | null {
  const trimmed = input.trim();
  if (!/^\+?[\d\s\-().]+$/.test(trimmed)) return null;
  let digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("00")) digits = digits.slice(2);
  if (/^01[3-9]\d{8}$/.test(digits)) return `88${digits}`;
  if (digits.startsWith("880")) {
    return /^8801[3-9]\d{8}$/.test(digits) ? digits : null;
  }
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : null;
}

/** Coerce whatever the API returned into a clean list (bad rows dropped). */
export function normalizeWhatsAppSettings(value: unknown): WhatsAppSettings {
  const raw =
    value && typeof value === "object" && Array.isArray((value as WhatsAppSettings).numbers)
      ? (value as WhatsAppSettings).numbers
      : [];
  const numbers: WhatsAppNumber[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry.number !== "string") continue;
    const number = normalizeWhatsAppNumber(entry.number);
    if (!number) continue;
    numbers.push({
      label: typeof entry.label === "string" ? entry.label.trim() : "",
      number,
    });
  }
  return { numbers: numbers.slice(0, MAX_WHATSAPP_NUMBERS) };
}

/** Chat link that opens WhatsApp (app on phones, web on desktop). */
export function whatsAppLink(number: string): string {
  return `https://wa.me/${number}`;
}

/** Human-readable form: Bangladeshi numbers as +880 1712 345678. */
export function formatWhatsAppNumber(number: string): string {
  const bd = /^880(1\d{3})(\d{6})$/.exec(number);
  if (bd) return `+880 ${bd[1]} ${bd[2]}`;
  return `+${number}`;
}
