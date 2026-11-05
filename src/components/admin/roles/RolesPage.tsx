"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useAuth } from "@/context/auth-context";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { DataNotice } from "@/components/admin/ui/DataNotice";
import {
  createStaffInvitation,
  fetchStaffOverview,
  fetchStaffRoleConfiguration,
  revokeStaffInvitation,
  updateManagerPermissions,
  updateStaffRole,
  updateStaffStatus,
  type InvitationDelivery,
  type StaffOverview,
  type StaffRole,
  type StaffRoleConfiguration,
  type StaffStatus,
} from "@/services/staffApi";

function expiryLabel(value: string) {
  return new Date(value).toLocaleString();
}

export function RolesPage() {
  const { account } = useAuth();
  const [overview, setOverview] = useState<StaffOverview | null>(null);
  const [configuration, setConfiguration] = useState<StaffRoleConfiguration | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<StaffRole>("manager");
  const [delivery, setDelivery] = useState<InvitationDelivery | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);

  const loadData = useCallback(async () => {
    const [staffData, roleData] = await Promise.all([
      fetchStaffOverview(),
      fetchStaffRoleConfiguration(),
    ]);
    setOverview(staffData);
    setConfiguration(roleData);
    setSelectedPermissions(
      roleData.roles.find((item) => item.name === "manager")?.permissions ?? [],
    );
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([fetchStaffOverview(), fetchStaffRoleConfiguration()])
      .then(([staffData, roleData]) => {
        if (!active) return;
        setOverview(staffData);
        setConfiguration(roleData);
        setSelectedPermissions(
          roleData.roles.find((item) => item.name === "manager")?.permissions ?? [],
        );
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Staff and role settings could not be loaded.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const adminCount = useMemo(
    () => overview?.staff.filter((member) => member.role === "admin" && member.status === "active").length ?? 0,
    [overview],
  );

  async function refresh() {
    await loadData();
  }

  async function inviteStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    setDelivery(null);
    try {
      const result = await createStaffInvitation({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        role,
      });
      setDelivery(result.delivery);
      setNotice(
        result.delivery.status === "sent"
          ? `Invitation email sent to ${result.invitation.email}.`
          : `The invitation for ${result.invitation.email} was created, but was not emailed. Share the one-time setup link below before it expires.`,
      );
      setFullName("");
      setEmail("");
      setPhone("");
      await refresh();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The staff invitation could not be created.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function savePermissions() {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await updateManagerPermissions(selectedPermissions);
      setNotice("Manager permissions saved.");
      await refresh();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Manager permissions could not be saved.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function runStaffAction(action: () => Promise<void>, successMessage: string) {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(successMessage);
      await refresh();
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : "The staff change failed.",
      );
    } finally {
      setSaving(false);
    }
  }

  function togglePermission(code: string) {
    setSelectedPermissions((current) =>
      current.includes(code)
        ? current.filter((value) => value !== code)
        : [...current, code].sort(),
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Access control"
        title="Staff & roles"
        description="Invite staff to fixed roles, manage active accounts, and control the manager permission set."
      />

      <DataNotice>
        Only admins with staff-management access can use this page. Admin permissions are fixed;
        the manager role cannot receive <code>staff.manage</code> or <code>reviews.manage</code>.
        At least one active admin is always protected.
      </DataNotice>

      {error && (
        <p className="rounded-md border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="rounded-md border border-success/30 bg-success/5 px-4 py-3 text-sm text-success" role="status">
          {notice}
        </p>
      )}
      {delivery?.status === "manual_link" && (
        <Card>
          <h2 className="font-semibold text-foreground">One-time setup link</h2>
          <p className="mt-1 break-all text-sm text-muted">
            Share this link directly with the invited staff member. It expires after 24 hours and
            will not be shown again.
          </p>
          <a
            className="mt-3 block break-all text-sm font-medium text-brand-copper underline"
            href={delivery.invitationUrl}
          >
            {delivery.invitationUrl}
          </a>
        </Card>
      )}

      <section className="grid gap-4">
        <div>
          <h2 className="text-xl font-semibold text-foreground">Invite staff</h2>
          <p className="mt-1 text-sm text-muted">
            Invite an admin or manager. Setup links expire after 24 hours and are single-use.
          </p>
        </div>
        <Card>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={inviteStaff}>
            <Input
              autoComplete="name"
              id="staff-full-name"
              label="Full name"
              maxLength={120}
              onChange={(event) => setFullName(event.target.value)}
              required
              value={fullName}
            />
            <Input
              autoComplete="email"
              id="staff-email"
              label="Email"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
            <Input
              autoComplete="tel"
              id="staff-phone"
              label="Phone"
              maxLength={32}
              onChange={(event) => setPhone(event.target.value)}
              required
              type="tel"
              value={phone}
            />
            <Select
              id="staff-role"
              label="Role"
              onChange={(event) => setRole(event.target.value as StaffRole)}
              value={role}
            >
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
            </Select>
            <div className="sm:col-span-2">
              <Button disabled={saving} type="submit" variant="secondary">
                {saving ? "Creating invitation…" : "Create invitation"}
              </Button>
            </div>
          </form>
        </Card>
      </section>

      <section className="grid gap-4">
        <div>
          <h2 className="text-xl font-semibold text-foreground">Fixed role permissions</h2>
          <p className="mt-1 text-sm text-muted">
            Admin access is locked. Choose which operational permissions are granted to managers.
          </p>
        </div>
        {loading || !configuration ? (
          <Card><p aria-live="polite" className="text-sm text-muted">Loading role permissions…</p></Card>
        ) : (
          <>
            <Card className="grid gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-foreground">Admin</h3>
                  <p className="text-sm text-muted">Fixed full access; only admins can manage staff.</p>
                </div>
                <Badge tone="brand">
                  {configuration.roles.find((item) => item.name === "admin")?.memberCount ?? 0} members
                </Badge>
              </div>
              <p className="text-sm text-muted">
                {configuration.roles.find((item) => item.name === "admin")?.permissions.length ?? 0} permissions, locked
              </p>
            </Card>
            <Card className="grid gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-foreground">Manager</h3>
                  <p className="text-sm text-muted">
                    {configuration.roles.find((item) => item.name === "manager")?.memberCount ?? 0} staff members
                  </p>
                </div>
                <Button disabled={saving} onClick={() => void savePermissions()} variant="secondary">
                  Save manager permissions
                </Button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {configuration.permissions.map((permission) => {
                  const locked = permission.adminOnly;
                  return (
                    <label className="flex items-start gap-3 rounded-md border border-border p-3" key={permission.code}>
                      <input
                        checked={locked || selectedPermissions.includes(permission.code)}
                        disabled={saving || locked}
                        onChange={() => togglePermission(permission.code)}
                        type="checkbox"
                      />
                      <span>
                        <span className="block text-sm font-semibold text-foreground">{permission.code}</span>
                        <span className="block text-xs leading-5 text-muted">
                          {permission.description}{locked ? " Admin-only." : ""}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </Card>
          </>
        )}
      </section>

      <section className="grid gap-4">
        <div>
          <h2 className="text-xl font-semibold text-foreground">Staff accounts</h2>
          <p className="mt-1 text-sm text-muted">
            Disabling an account revokes all active sessions. There must always be an active admin.
          </p>
        </div>
        {loading ? (
          <Card><p aria-live="polite" className="text-sm text-muted">Loading staff accounts…</p></Card>
        ) : !overview?.staff.length ? (
          <EmptyState description="Invite an admin or manager to get started." title="No staff accounts" />
        ) : (
          <div className="grid gap-3">
            {overview.staff.map((member) => (
              <Card className="grid gap-4 sm:grid-cols-[1fr_auto_auto]" key={member.id}>
                <div>
                  <p className="font-semibold text-foreground">{member.fullName}</p>
                  <p className="text-sm text-muted">{member.email} · {member.phone}</p>
                  <p className="mt-1 text-xs text-muted">Added {expiryLabel(member.createdAt)}</p>
                </div>
                <Select
                  aria-label={`Role for ${member.fullName}`}
                  id={`staff-role-${member.id}`}
                  label="Role"
                  disabled={saving || (member.role === "admin" && adminCount <= 1)}
                  onChange={(event) => {
                    const nextRole = event.target.value as StaffRole;
                    if (nextRole !== member.role) {
                      void runStaffAction(
                        () => updateStaffRole(member.id, nextRole),
                        `${member.fullName} is now ${nextRole}.`,
                      );
                    }
                  }}
                  value={member.role}
                >
                  <option value="manager">Manager</option>
                  <option value="admin">Admin</option>
                </Select>
                <Select
                  aria-label={`Status for ${member.fullName}`}
                  id={`staff-status-${member.id}`}
                  label="Status"
                  disabled={saving || member.id === account?.id || (member.role === "admin" && adminCount <= 1)}
                  onChange={(event) => {
                    const nextStatus = event.target.value as StaffStatus;
                    if (nextStatus !== member.status) {
                      void runStaffAction(
                        () => updateStaffStatus(member.id, nextStatus),
                        `${member.fullName} was ${nextStatus}.`,
                      );
                    }
                  }}
                  value={member.status}
                >
                  <option value="active">Active</option>
                  <option value="disabled">Disabled</option>
                </Select>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="grid gap-4">
        <div>
          <h2 className="text-xl font-semibold text-foreground">Pending invitations</h2>
          <p className="mt-1 text-sm text-muted">Unaccepted invitations expire after 24 hours.</p>
        </div>
        {loading ? (
          <Card><p aria-live="polite" className="text-sm text-muted">Loading invitations…</p></Card>
        ) : !overview?.invitations.length ? (
          <EmptyState description="New invitations will appear here until accepted or expired." title="No pending invitations" />
        ) : (
          <div className="grid gap-3">
            {overview.invitations.map((invitation) => (
              <Card className="flex flex-wrap items-center justify-between gap-4" key={invitation.id}>
                <div>
                  <p className="font-semibold text-foreground">{invitation.fullName}</p>
                  <p className="text-sm text-muted">{invitation.email} · {invitation.role}</p>
                  <p className="text-xs text-muted">Expires {expiryLabel(invitation.expiresAt)}</p>
                </div>
                <Button
                  disabled={saving}
                  onClick={() => void runStaffAction(
                    () => revokeStaffInvitation(invitation.id),
                    `Invitation for ${invitation.email} revoked.`,
                  )}
                  variant="outline"
                >
                  Revoke invitation
                </Button>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
