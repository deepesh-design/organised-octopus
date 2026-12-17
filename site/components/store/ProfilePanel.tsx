"use client";

import type { User } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";
import { saveProfile, supabase, type Profile } from "@/lib/store/account";
import {
  EMPTY_ADDRESS,
  addressOneLine,
  deleteAddress,
  fullName,
  loadAddresses,
  loadEmailUpdates,
  saveAddress,
  setEmailUpdates,
  type Address,
  type AddressDraft,
} from "@/lib/store/addresses";
import { ACCOUNT_URL, storeHref } from "@/lib/store/config";
import { AddressFields, Check, Field, addressProblems } from "./FormBits";
import { Modal } from "./Modal";

/**
 * The Profile section, laid out like Shopify's customer accounts: name with
 * Edit, sign-in email, saved addresses (add, edit, delete, default), email
 * updates on or off, and signing out here or everywhere.
 */
export function ProfilePanel({ user, profile, onProfile, country }: { user: User; profile: Profile; onProfile: (p: Profile) => void; country: string }) {
  const [addresses, setAddresses] = useState<Address[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [news, setNews] = useState<boolean | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [editing, setEditing] = useState<Address | "new" | null>(null);

  const reload = useCallback(() => {
    loadAddresses()
      .then(setAddresses)
      .catch(() => {
        setAddresses([]);
        setFailed(true);
      });
  }, []);

  useEffect(() => {
    reload();
    if (user.email)
      loadEmailUpdates(user.email)
        .then(setNews)
        .catch(() => setNews(false));
  }, [reload, user.email]);

  const signOut = async (everywhere: boolean) => {
    await supabase().auth.signOut({ scope: everywhere ? "global" : "local" });
    location.replace(ACCOUNT_URL ?? storeHref());
  };

  const name = profile.full_name.trim();

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h1 className={`text-[28px] leading-tight font-semibold tracking-[-0.03em] ${name ? "" : "text-(--oo-muted)"}`}>{name || "Add your name"}</h1>
        <SmallButton onClick={() => setEditingName(true)}>Edit</SmallButton>
      </div>
      <div className="oo-sans mt-5 flex items-center justify-between gap-4 border border-(--oo-line) bg-(--oo-bg) px-5 py-4 text-[15px]">
        <span className="text-(--oo-muted)">Email</span>
        <span className="min-w-0 truncate">{user.email}</span>
      </div>

      <div className="mt-12 flex items-center justify-between gap-4">
        <h2 className="text-[22px] leading-tight font-semibold tracking-[-0.025em]">Addresses</h2>
        <SmallButton onClick={() => setEditing("new")}>Add</SmallButton>
      </div>
      {addresses === null ? (
        <div className="mt-5 h-24 border border-(--oo-line)" aria-busy="true" />
      ) : addresses.length === 0 ? (
        <div className="oo-sans mt-5 border border-(--oo-line) bg-(--oo-bg) px-5 py-6 text-[15px] text-(--oo-muted)">
          {failed ? "Your addresses couldn’t be loaded right now. Please try again shortly." : "No saved addresses yet. Add one, or it’s saved for you at checkout."}
        </div>
      ) : (
        <ul className="mt-5 divide-y divide-(--oo-line) border border-(--oo-line) bg-(--oo-bg)">
          {addresses.map((a) => (
            <li key={a.id}>
              <button type="button" onClick={() => setEditing(a)} className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-(--oo-card)">
                <span className="grid h-10 w-10 shrink-0 place-items-center bg-(--oo-card)" aria-hidden="true">
                  <svg width="14" height="18" viewBox="0 0 14 18" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M7 17s6-5.6 6-10A6 6 0 001 7c0 4.4 6 10 6 10z" />
                    <circle cx="7" cy="7" r="2" />
                  </svg>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2 text-[16px] font-medium">
                    {fullName(a) || "No name"}
                    {a.is_default && <span className="oo-label border border-current px-1.5 py-0.5">Default</span>}
                  </span>
                  <span className="oo-sans mt-0.5 block text-[14px] text-(--oo-muted)">{addressOneLine(a)}</span>
                  {a.phone && <span className="oo-sans block text-[14px] text-(--oo-muted)">{a.phone}</span>}
                </span>
                <svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" className="shrink-0">
                  <path d="M1 1l6 6-6 6" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}

      <h2 className="mt-12 text-[22px] leading-tight font-semibold tracking-[-0.025em]">Marketing preferences</h2>
      <div className="oo-sans mt-5 flex items-center justify-between gap-4 border border-(--oo-line) bg-(--oo-bg) px-5 py-4 text-[15px]">
        <span className="flex items-center gap-3">
          <svg width="18" height="14" viewBox="0 0 18 14" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
            <rect x="0.7" y="0.7" width="16.6" height="12.6" />
            <path d="M1 1l8 6.5L17 1" />
          </svg>
          <span>
            Email
            <span className="block text-[13px] text-(--oo-muted)">An occasional email when something new is ready.</span>
          </span>
        </span>
        <Toggle
          label="Email me when something new is ready"
          checked={!!news}
          disabled={news === null}
          onChange={async (on) => {
            const before = news;
            setNews(on);
            try {
              await setEmailUpdates(user.email ?? "", on, country);
            } catch {
              setNews(before);
            }
          }}
        />
      </div>

      <div className="mt-12 flex flex-wrap items-center gap-6">
        <SmallButton onClick={() => signOut(false)}>Sign out</SmallButton>
        <button type="button" onClick={() => signOut(true)} className="oo-sans text-[15px] underline underline-offset-2 hover:no-underline">
          Sign out of all devices
        </button>
      </div>

      <NameModal open={editingName} onClose={() => setEditingName(false)} user={user} profile={profile} onSaved={onProfile} />
      <AddressModal
        key={editing === "new" ? "new" : editing?.id ?? "none"}
        open={editing !== null}
        address={editing === "new" ? null : editing}
        firstAddress={!addresses?.length}
        country={country}
        name={name}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          reload();
        }}
        userId={user.id}
      />
    </div>
  );
}

export function SmallButton({ onClick, children, type = "button", disabled }: { onClick?: () => void; children: React.ReactNode; type?: "button" | "submit"; disabled?: boolean }) {
  return (
    <button type={type} onClick={onClick} disabled={disabled} className="shrink-0 border border-current px-4 py-2 text-[15px] hover:bg-(--oo-fg) hover:text-(--oo-bg) disabled:opacity-40">
      {children}
    </button>
  );
}

/** A square on/off switch. */
function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 shrink-0 border border-current transition-colors disabled:opacity-40 ${checked ? "bg-(--oo-fg)" : ""}`}
    >
      <span className={`absolute top-[3px] h-[20px] w-[20px] transition-transform ${checked ? "translate-x-[23px] bg-(--oo-bg)" : "translate-x-[3px] bg-current"}`} style={{ left: 0 }} />
    </button>
  );
}

function Actions({ saving, onCancel, label = "Save", children }: { saving: boolean; onCancel: () => void; label?: string; children?: React.ReactNode }) {
  return (
    <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
      <div>{children}</div>
      <div className="flex items-center gap-5">
        <button type="button" onClick={onCancel} className="oo-sans text-[15px] underline underline-offset-2">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="bg-(--oo-fg) px-7 py-3 text-[16px] text-(--oo-bg) hover:opacity-85 disabled:opacity-50">
          {saving ? "Saving…" : label}
        </button>
      </div>
    </div>
  );
}

function NameModal({ open, onClose, user, profile, onSaved }: { open: boolean; onClose: () => void; user: User; profile: Profile; onSaved: (p: Profile) => void }) {
  const [first, ...rest] = profile.full_name.trim().split(/\s+/);
  return (
    <Modal open={open} title="Edit profile" onClose={onClose}>
      {open && <NameForm key={profile.full_name} initialFirst={first ?? ""} initialLast={rest.join(" ")} email={user.email ?? ""} onCancel={onClose} onSave={async (full) => {
        const next = { ...profile, full_name: full };
        await saveProfile(user.id, next);
        onSaved(next);
        onClose();
      }} />}
    </Modal>
  );
}

function NameForm({ initialFirst, initialLast, email, onCancel, onSave }: { initialFirst: string; initialLast: string; email: string; onCancel: () => void; onSave: (full: string) => Promise<void> }) {
  const [firstName, setFirst] = useState(initialFirst);
  const [lastName, setLast] = useState(initialLast);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        setError("");
        try {
          await onSave(`${firstName.trim()} ${lastName.trim()}`.trim());
        } catch {
          setError("That didn’t save. Please try again.");
          setSaving(false);
        }
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="First name">
          <input value={firstName} onChange={(e) => setFirst(e.target.value)} autoComplete="given-name" className="oo-input" />
        </Field>
        <Field label="Last name">
          <input value={lastName} onChange={(e) => setLast(e.target.value)} autoComplete="family-name" className="oo-input" />
        </Field>
        <Field label="Email" className="col-span-2" hint="The email you sign in with. To change it, email us.">
          <input value={email} readOnly className="oo-input cursor-default text-(--oo-muted)" />
        </Field>
      </div>
      <p className="oo-sans mt-3 min-h-[1.25em] text-[14px] text-(--oo-brand)" role="alert">
        {error}
      </p>
      <Actions saving={saving} onCancel={onCancel} />
    </form>
  );
}

function AddressModal({
  open,
  address,
  firstAddress,
  country,
  name,
  onClose,
  onSaved,
  userId,
}: {
  open: boolean;
  address: Address | null;
  firstAddress: boolean;
  country: string;
  name: string;
  onClose: () => void;
  onSaved: () => void;
  userId: string;
}) {
  const [first, ...rest] = name.split(/\s+/);
  const [value, setValue] = useState<AddressDraft>(() =>
    address ? { ...address } : { ...EMPTY_ADDRESS, country: country === "United States" ? "United States" : "India", first_name: first ?? "", last_name: rest.join(" "), is_default: firstAddress },
  );
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const errors = addressProblems(value);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (Object.keys(errors).length) return;
    setSaving(true);
    setError("");
    try {
      await saveAddress(userId, value, address?.id);
      onSaved();
    } catch (err) {
      setError(/too many/i.test((err as Error)?.message ?? "") ? "You can save up to 20 addresses." : "That didn’t save. Please try again.");
      setSaving(false);
    }
  }

  async function remove() {
    if (!address || !confirm("Delete this address?")) return;
    setSaving(true);
    try {
      await deleteAddress(userId, address);
      onSaved();
    } catch {
      setError("That didn’t delete. Please try again.");
      setSaving(false);
    }
  }

  return (
    <Modal open={open} title={address ? "Edit address" : "Add address"} onClose={onClose} wide>
      <form noValidate onSubmit={submit}>
        <AddressFields value={value} onChange={setValue} errors={tried ? errors : {}} />
        <Check checked={value.is_default} onChange={(v) => setValue({ ...value, is_default: v })} className="mt-5">
          This is my default address
        </Check>
        <p className="oo-sans mt-3 min-h-[1.25em] text-[14px] text-(--oo-brand)" role="alert">
          {error || (tried && Object.keys(errors).length ? "Please check the highlighted fields." : "")}
        </p>
        <Actions saving={saving} onCancel={onClose}>
          {address && (
            <button type="button" onClick={remove} className="oo-sans text-[15px] text-(--oo-brand) underline underline-offset-2">
              Delete address
            </button>
          )}
        </Actions>
      </form>
    </Modal>
  );
}
