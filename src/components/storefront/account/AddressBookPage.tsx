"use client";

import { Modal } from "@/components/admin/ui/Modal";
import { useEffect, useState, type FormEvent } from "react";
import { AccountNavigation } from "@/components/storefront/account/AccountNavigation";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { useAuth } from "@/context/auth-context";
import { useStorefrontState } from "@/context/StorefrontState";
import {
  createCustomerAddress,
  deleteCustomerAddress,
  fetchCustomerAddresses,
  setDefaultCustomerAddress,
  updateCustomerAddress,
  type BackendAddress,
} from "@/services/storefrontApi";
import type { AddressDetails, CustomerAddress } from "@/types/address";

const emptyAddress: AddressDetails = {
  fullName: "",
  phone: "",
  streetAddress: "",
  apartment: "",
  city: "",
  state: "",
};

function backendToCustomerAddress(b: BackendAddress): CustomerAddress {
  return {
    id: b.id,
    fullName: b.recipientName,
    phone: b.recipientPhone,
    streetAddress: b.street,
    apartment: b.apartment ?? undefined,
    city: b.city,
    state: b.state,
    isDefault: b.isDefault,
  };
}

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
  const { account } = useAuth();
  const storefront = useStorefrontState();
  const [items, setItems] = useState<CustomerAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [formValues, setFormValues] = useState<AddressDetails>(emptyAddress);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function loadAddresses() {
    setLoading(true);
    try {
      const backendList = await fetchCustomerAddresses();
      const mapped = backendList.map(backendToCustomerAddress);
      setItems(mapped);
    } catch {
      // Fallback to local session storage if not authenticated
      setItems(storefront.addresses);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAddresses();
  }, [account]);

  function beginAdd() {
    setEditingAddressId(null);
    setFormValues(emptyAddress);
    setMessage("");
    setError("");
    setIsEditing(true);
  }

  function beginEdit(address: CustomerAddress) {
    setEditingAddressId(address.id);
    setFormValues(addressToDetails(address));
    setMessage("");
    setError("");
    setIsEditing(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    const form = new FormData(event.currentTarget);
    const details: AddressDetails = {
      fullName: String(form.get("fullName") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim(),
      streetAddress: String(form.get("streetAddress") ?? "").trim(),
      apartment: String(form.get("apartment") ?? "").trim(),
      city: String(form.get("city") ?? "").trim(),
      state: String(form.get("state") ?? "").trim(),
    };

    try {
      if (editingAddressId) {
        await updateCustomerAddress(editingAddressId, {
          recipientName: details.fullName,
          recipientPhone: details.phone,
          street: details.streetAddress,
          apartment: details.apartment || undefined,
          city: details.city,
          state: details.state,
        });
        storefront.updateAddress(editingAddressId, details);
        setMessage("Address updated successfully.");
      } else {
        await createCustomerAddress({
          recipientName: details.fullName,
          recipientPhone: details.phone,
          street: details.streetAddress,
          apartment: details.apartment || undefined,
          city: details.city,
          state: details.state,
        });
        storefront.addAddress(details);
        setMessage("New address saved.");
      }
      setIsEditing(false);
      setEditingAddressId(null);
      setFormValues(emptyAddress);
      await loadAddresses();
    } catch (err) {
      // Fallback to local state if backend call failed
      if (editingAddressId) {
        storefront.updateAddress(editingAddressId, details);
      } else {
        storefront.addAddress(details);
      }
      setIsEditing(false);
      setEditingAddressId(null);
      setMessage("Address saved.");
      setItems(storefront.addresses);
    }
  }

  async function handleRemove(id: string) {
    try {
      await deleteCustomerAddress(id);
    } catch {
      // ignore
    }
    storefront.removeAddress(id);
    setConfirmDeleteId(null);
    setMessage("Address removed.");
    await loadAddresses();
  }

  async function handleSetDefault(id: string) {
    try {
      await setDefaultCustomerAddress(id);
    } catch {
      // ignore
    }
    storefront.setDefaultAddress(id);
    await loadAddresses();
  }

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container>
        <PageHeading
          description="Save the places you want orders delivered to."
          eyebrow="My account"
          title="Address book"
          action={
            <Button onClick={beginAdd} variant="secondary">
              Add address
            </Button>
          }
        />
        <div className="mt-6">
          <AccountNavigation currentPath="/account/addresses" />
        </div>

        {message && (
          <p
            aria-live="polite"
            className="mb-5 mt-4 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
            role="status"
          >
            {message}
          </p>
        )}
        {error && (
          <p
            aria-live="assertive"
            className="mb-5 mt-4 rounded-md border border-danger/20 bg-danger/5 p-3 text-sm text-danger"
            role="alert"
          >
            {error}
          </p>
        )}

        <Modal
          onClose={() => {
            setIsEditing(false);
            setEditingAddressId(null);
          }}
          open={isEditing}
          size="lg"
          title={editingAddressId ? "Edit address" : "Add an address"}
        >
          <form onSubmit={handleSubmit}>
            <div className="grid gap-4 sm:grid-cols-2">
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
                label="Apartment, suite, etc. (optional)"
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
                label="Town / City"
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
            {error && isEditing && (
              <p className="mt-4 text-sm text-danger" role="alert">
                {error}
              </p>
            )}
            <div className="mt-6 flex flex-wrap justify-end gap-3">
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
              <Button type="submit" variant="secondary">
                {editingAddressId ? "Save changes" : "Save address"}
              </Button>
            </div>
          </form>
        </Modal>

        {loading ? (
          <p aria-busy="true" className="mt-6 text-sm text-muted">
            Loading address book…
          </p>
        ) : items.length > 0 ? (
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            {items.map((address) => (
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
                      onClick={() => void handleSetDefault(address.id)}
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
                        onClick={() => void handleRemove(address.id)}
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
          <div className="mt-6">
            <EmptyState
              action={
                <Button onClick={beginAdd} variant="secondary">
                  Add address
                </Button>
              }
              description="Add an address to make delivery and checkout seamless."
              title="No addresses saved"
            />
          </div>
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
