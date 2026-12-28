"use client";

import { ZonePicker } from "@/src/components/cart/ZonePicker";
import { DrawnCheck } from "@/src/components/motion/DrawnCheck";
import { Input } from "@/src/components/ui/Input";
import { validateShipping } from "@/src/lib/checkout-validation";
import type { DeliveryZone } from "@/src/lib/constants";

export interface ShippingFormValues {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  zipCode: string;
}

interface ShippingFormProps {
  values: ShippingFormValues;
  onChange: (v: ShippingFormValues) => void;
  /** Problems found when the order was submitted. */
  errors: Record<string, string>;
  deliveryZone: DeliveryZone;
  onDeliveryZoneChange: (zone: DeliveryZone) => void;
}

/*
  Only what a courier needs: name, mobile and one address line.
  Customers said the old seven-field form felt like an NID application.
  City is filled in from the delivery area (see app/checkout/page.tsx).
*/
const FIELDS = [
  { name: "firstName", label: "Your name / আপনার নাম", autoComplete: "name", placeholder: "e.g. Nusrat Jahan" },
  { name: "phone", label: "Mobile number / মোবাইল নম্বর", type: "tel", inputMode: "tel", autoComplete: "tel", placeholder: "01XXXXXXXXX", hint: "We call this number before delivery / ডেলিভারির আগে কল করা হবে" },
  { name: "address", label: "Full address / পুরো ঠিকানা", autoComplete: "street-address", placeholder: "House/Road, Area, Thana, District", hint: "বাসা/রোড, এলাকা, থানা, জেলা" },
] as const;

export const SHIPPING_FIELD_ID = (name: string) => `checkout-${name}`;
export const SHIPPING_FIELD_COUNT = FIELDS.length;

export function ShippingForm({ values, onChange, errors, deliveryZone, onDeliveryZoneChange }: ShippingFormProps) {
  const problems = validateShipping(values);
  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-[13px] font-semibold text-fg">Delivery area / ডেলিভারি এলাকা</p>
        <ZonePicker id="checkout" zone={deliveryZone} onChange={onDeliveryZoneChange} />
      </div>
      {FIELDS.map(({ name, ...field }) => {
        // A submitted error leaves as soon as the field is right.
        const error = errors[name] && problems[name];
        return (
          <Input
            key={name}
            id={SHIPPING_FIELD_ID(name)}
            required
            {...field}
            value={values[name]}
            onChange={(event) => onChange({ ...values, [name]: event.target.value })}
            error={error || undefined}
            trailingIcon={problems[name] ? undefined : <DrawnCheck className="h-5 w-5 text-success" />}
            className="h-12! text-base! sm:text-[15px]!"
          />
        );
      })}
    </div>
  );
}
