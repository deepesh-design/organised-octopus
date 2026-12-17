"use client";

import { INDIAN_STATES } from "@/lib/store/india";
import type { AddressDraft } from "@/lib/store/addresses";

/** Shared form pieces for the account windows and checkout (square fields, label above). */

export function Field({ label, error, hint, className = "", children }: { label: string; error?: string; hint?: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={`oo-sans block text-[14px] ${className}`}>
      <span className="mb-1.5 block">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-[13px] text-(--oo-brand)">{error}</span> : hint ? <span className="mt-1 block text-[13px] text-(--oo-muted)">{hint}</span> : null}
    </label>
  );
}

export function StateSelect({ value, onChange, auto, invalid }: { value: string; onChange: (v: string) => void; auto: string; invalid: boolean }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} autoComplete={auto} className="oo-select" aria-invalid={invalid}>
      <option value="" disabled>
        Select
      </option>
      {INDIAN_STATES.map((s) => (
        <option key={s} value={s}>
          {s}
        </option>
      ))}
    </select>
  );
}

export function Check({ checked, onChange, children, className = "mt-3" }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode; className?: string }) {
  return (
    <label className={`oo-sans flex cursor-pointer items-center gap-3 text-[15px] ${className}`}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-[18px] w-[18px] accent-(--oo-fg)" />
      {children}
    </label>
  );
}

export function Radio({ checked, onChange, name, children }: { checked: boolean; onChange: () => void; name: string; children: React.ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 px-4 py-4 text-[16px]">
      <input type="radio" name={name} checked={checked} onChange={onChange} className="h-[18px] w-[18px] shrink-0 accent-(--oo-fg)" />
      {children}
    </label>
  );
}

export const COUNTRY_OPTIONS = ["India", "United States"] as const;

const PIN_RE = /^[1-9][0-9]{5}$/;
const ZIP_RE = /^[0-9]{5}(-[0-9]{4})?$/;
const IN_PHONE_RE = /^(\+91)?[6-9][0-9]{9}$/;
const US_PHONE_RE = /^(\+1)?[2-9][0-9]{9}$/;
export const cleanPhone = (p: string) => p.replace(/[\s().-]/g, "").replace(/^0(?=\d{10}$)/, "");

export type AddressErrors = Partial<Record<keyof AddressDraft, string>>;

/** What's missing or wrong in an address, field by field. */
export function addressProblems(a: AddressDraft, { name = true, phone = true } = {}): AddressErrors {
  const out: AddressErrors = {};
  const india = a.country !== "United States";
  if (name && !a.first_name.trim()) out.first_name = "Enter a first name";
  if (!a.line1.trim()) out.line1 = "Enter an address";
  if (!a.city.trim()) out.city = "Enter a city";
  if (!a.state.trim()) out.state = india ? "Select a state" : "Enter a state";
  if (india ? !PIN_RE.test(a.postal_code.trim()) : !ZIP_RE.test(a.postal_code.trim())) out.postal_code = india ? "Enter a 6-digit PIN code" : "Enter a 5-digit ZIP code";
  if (phone && !(india ? IN_PHONE_RE : US_PHONE_RE).test(cleanPhone(a.phone))) out.phone = "Enter a 10-digit mobile number";
  return out;
}

/**
 * An address form: country, name, address, city / state / PIN, phone.
 * `section` sets the browser's autofill group ("shipping", "billing").
 */
export function AddressFields({
  value,
  onChange,
  errors = {},
  section = "shipping",
  name = true,
  phone = true,
  lockCountry = false,
}: {
  value: AddressDraft;
  onChange: (next: AddressDraft) => void;
  errors?: AddressErrors;
  section?: string;
  name?: boolean;
  phone?: boolean;
  lockCountry?: boolean;
}) {
  const set = (k: keyof AddressDraft) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onChange({ ...value, [k]: e.target.value });
  const india = value.country !== "United States";
  const err = (k: keyof AddressDraft) => errors[k];
  return (
    <div className="grid grid-cols-2 gap-3">
      <Field label="Country/Region" className="col-span-2">
        {lockCountry ? (
          <input value={value.country} readOnly className="oo-input cursor-default text-(--oo-muted)" />
        ) : (
          <select value={value.country} onChange={(e) => onChange({ ...value, country: e.target.value, state: "" })} autoComplete={`${section} country-name`} className="oo-select">
            {COUNTRY_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        )}
      </Field>
      {name && (
        <>
          <Field label="First name" error={err("first_name")}>
            <input value={value.first_name} onChange={set("first_name")} autoComplete={`${section} given-name`} className="oo-input" aria-invalid={!!err("first_name")} />
          </Field>
          <Field label="Last name">
            <input value={value.last_name} onChange={set("last_name")} autoComplete={`${section} family-name`} className="oo-input" />
          </Field>
        </>
      )}
      <Field label="Address" className="col-span-2" error={err("line1")}>
        <input value={value.line1} onChange={set("line1")} autoComplete={`${section} address-line1`} className="oo-input" aria-invalid={!!err("line1")} />
      </Field>
      <Field label="Apartment, suite, etc. (optional)" className="col-span-2">
        <input value={value.line2} onChange={set("line2")} autoComplete={`${section} address-line2`} className="oo-input" />
      </Field>
      <div className="col-span-2 grid gap-3 sm:grid-cols-3">
        <Field label="City" error={err("city")}>
          <input value={value.city} onChange={set("city")} autoComplete={`${section} address-level2`} className="oo-input" aria-invalid={!!err("city")} />
        </Field>
        <Field label="State" error={err("state")}>
          {india ? (
            <StateSelect value={value.state} onChange={(v) => onChange({ ...value, state: v })} auto={`${section} address-level1`} invalid={!!err("state")} />
          ) : (
            <input value={value.state} onChange={set("state")} autoComplete={`${section} address-level1`} className="oo-input" aria-invalid={!!err("state")} />
          )}
        </Field>
        <Field label={india ? "PIN code" : "ZIP code"} error={err("postal_code")}>
          <input
            value={value.postal_code}
            onChange={set("postal_code")}
            autoComplete={`${section} postal-code`}
            inputMode="numeric"
            maxLength={india ? 6 : 10}
            className="oo-input"
            aria-invalid={!!err("postal_code")}
          />
        </Field>
      </div>
      {phone && (
        <Field label="Phone" className="col-span-2" error={err("phone")} hint="For the courier, about your delivery.">
          <input value={value.phone} onChange={set("phone")} type="tel" autoComplete={`${section} tel`} className="oo-input" aria-invalid={!!err("phone")} />
        </Field>
      )}
    </div>
  );
}
