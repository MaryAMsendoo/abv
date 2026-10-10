"use client";

import { useState, type FormEvent } from "react";
import { AccountNavigation } from "@/components/storefront/account/AccountNavigation";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { useStorefrontState } from "@/context/StorefrontState";
import type { AddressDetails, CustomerAddress } from "@/types/address";

const emptyAddress: AddressDetails = {
  fullName: "",
  phone: "",
  streetAddress: "",
  apartment: "",
  city: "",
  state: "",
};

function addressToDetails(address: CustomerAddress): AddressDetails {
  return {
    fullName: address.fullName,
    phone: address.phone,
    streetAddress: address.streetAddress,
    apartment: address.apartment ?? "",
    city: address.city,
    state: address.state,
  };
}

export function AddressBookPage() {
  const {
    addresses,
    addAddress,
    isHydrated,
    removeAddress,
    setDefaultAddress,
    updateAddress,
  } = useStorefrontState();
  const [isEditing, setIsEditing] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [formValues, setFormValues] = useState<AddressDetails>(emptyAddress);
  const [message, setMessage] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  function beginAdd() {
    setEditingAddressId(null);
    setFormValues(emptyAddress);
    setMessage("");
    setIsEditing(true);
  }

  function beginEdit(address: CustomerAddress) {
    setEditingAddressId(address.id);
    setFormValues(addressToDetails(address));
    setMessage("");
    setIsEditing(true);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const details: AddressDetails = {
      fullName: String(form.get("fullName") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim(),
      streetAddress: String(form.get("streetAddress") ?? "").trim(),
      apartment: String(form.get("apartment") ?? "").trim(),
      city: String(form.get("city") ?? "").trim(),
      state: String(form.get("state") ?? "").trim(),
    };

    if (editingAddressId) {
      if (!updateAddress(editingAddressId, details)) {
        setMessage("That temporary address is no longer available to edit.");
        return;
      }
      setMessage("Address updated for this visit.");
    } else {
      addAddress(details);
      setMessage("Address added for this visit.");
    }

    setIsEditing(false);
    setEditingAddressId(null);
    setFormValues(emptyAddress);
  }

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container>
        <PageHeading
          description="Add and manage delivery addresses in this temporary prototype session."
          eyebrow="Customer account"
          title="Address book"
          action={
            !isEditing ? (
              <Button onClick={beginAdd} variant="secondary">
                Add address
              </Button>
            ) : undefined
          }
        />
        <p className="mt-4 rounded-md border border-brand-copper/25 bg-brand-copper/5 p-3 text-sm leading-5 text-foreground">
          Privacy note: addresses are held only in temporary browser memory,
          not saved to localStorage or sent to a server. They clear when you
          refresh or close the app.
        </p>
        <div className="mt-6">
          <AccountNavigation currentPath="/account/addresses" />
        </div>

        {message && (
          <p
            aria-live="polite"
            className="mb-5 text-sm text-brand-copper"
            role="status"
          >
            {message}
          </p>
        )}

        {isEditing && (
          <form
            className="mb-6 rounded-lg border border-border bg-white p-5 sm:p-6"
            onSubmit={handleSubmit}
          >
            <h2 className="text-lg font-semibold text-foreground">
              {editingAddressId ? "Edit address" : "Add a new address"}
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Input
                autoComplete="name"
                id="address-name"
                label="Full name"
                name="fullName"
                onChange={(event) =>
                  setFormValues((current) => ({
                    ...current,
                    fullName: event.target.value,
                  }))
                }
                required
                value={formValues.fullName}
              />
              <Input
                autoComplete="tel"
                id="address-phone"
                label="Phone number"
                name="phone"
                onChange={(event) =>
                  setFormValues((current) => ({
                    ...current,
                    phone: event.target.value,
                  }))
                }
                required
                type="tel"
                value={formValues.phone}
              />
              <div className="sm:col-span-2">
                <Input
                  autoComplete="street-address"
                  id="address-street"
                  label="Street address"
                  name="streetAddress"
                  onChange={(event) =>
                    setFormValues((current) => ({
                      ...current,
                      streetAddress: event.target.value,
                    }))
                  }
                  required
                  value={formValues.streetAddress}
                />
              </div>
              <Input
                autoComplete="address-line2"
                id="address-apartment"
                label="Apartment, floor, etc. (optional)"
                name="apartment"
                onChange={(event) =>
                  setFormValues((current) => ({
                    ...current,
                    apartment: event.target.value,
                  }))
                }
                value={formValues.apartment}
              />
              <Input
                autoComplete="address-level2"
                id="address-city"
                label="Town / city"
                name="city"
                onChange={(event) =>
                  setFormValues((current) => ({
                    ...current,
                    city: event.target.value,
                  }))
                }
                required
                value={formValues.city}
              />
              <Input
                autoComplete="address-level1"
                id="address-state"
                label="State"
                name="state"
                onChange={(event) =>
                  setFormValues((current) => ({
                    ...current,
                    state: event.target.value,
                  }))
                }
                required
                value={formValues.state}
              />
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button type="submit" variant="secondary">
                Save address for this visit
              </Button>
              <Button
                onClick={() => {
                  setIsEditing(false);
                  setEditingAddressId(null);
                }}
                type="button"
                variant="outline"
              >
                Cancel
              </Button>
            </div>
          </form>
        )}

        {!isHydrated ? (
          <p aria-busy="true" className="text-sm text-muted">
            Loading address book…
          </p>
        ) : addresses.length > 0 ? (
          <ul className="grid gap-4 md:grid-cols-2">
            {addresses.map((address) => (
              <li
                className="rounded-lg border border-border bg-white p-5"
                key={address.id}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="font-semibold text-foreground">
                      {address.fullName}
                    </h2>
                    <p className="mt-1 text-sm text-muted">{address.phone}</p>
                  </div>
                  {address.isDefault && (
                    <span className="rounded-full bg-brand-copper/10 px-2.5 py-1 text-xs font-semibold text-brand-copper">
                      Default
                    </span>
                  )}
                </div>
                <address className="mt-4 not-italic text-sm leading-6 text-muted">
                  {address.streetAddress}
                  {address.apartment ? `, ${address.apartment}` : ""}
                  <br />
                  {address.city}, {address.state}
                </address>
                <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-border pt-4">
                  {!address.isDefault && (
                    <button
                      className="min-h-10 text-sm font-medium text-brand-copper hover:underline"
                      onClick={() => setDefaultAddress(address.id)}
                      type="button"
                    >
                      Set as default
                    </button>
                  )}
                  <button
                    className="min-h-10 text-sm font-medium text-foreground hover:text-brand-copper"
                    onClick={() => beginEdit(address)}
                    type="button"
                  >
                    Edit
                  </button>
                  {confirmDeleteId === address.id ? (
                    <>
                      <button
                        className="min-h-10 text-sm font-medium text-danger hover:underline"
                        onClick={() => {
                          removeAddress(address.id);
                          setConfirmDeleteId(null);
                          setMessage("Address removed from this visit.");
                        }}
                        type="button"
                      >
                        Confirm remove
                      </button>
                      <button
                        className="min-h-10 text-sm text-muted hover:underline"
                        onClick={() => setConfirmDeleteId(null)}
                        type="button"
                      >
                        Keep address
                      </button>
                    </>
                  ) : (
                    <button
                      className="min-h-10 text-sm font-medium text-danger hover:underline"
                      onClick={() => setConfirmDeleteId(address.id)}
                      type="button"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : !isEditing ? (
          <EmptyState
            action={
              <Button onClick={beginAdd} variant="secondary">
                Add address
              </Button>
            }
            description="Add a temporary address to preview the address-book interactions."
            title="No addresses in this session"
          />
        ) : null}
        <div className="mt-6">
          <ButtonLink href="/account" variant="outline">
            Back to account overview
          </ButtonLink>
        </div>
      </Container>
    </main>
  );
}
