"use client";

import { Modal } from "@/components/admin/ui/Modal";
import { useConfirm } from "@/components/admin/ui/ConfirmProvider";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useAuth } from "@/context/auth-context";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { PermissionPicker } from "@/components/admin/roles/PermissionPicker";
import {
  createStaffInvitation,
  fetchStaffOverview,
  fetchStaffRoleConfiguration,
  permissionLabel,
  revokeStaffInvitation,
  updateStaffPermissions,
  updateStaffRole,
  updateStaffStatus,
  type InvitationDelivery,
  type StaffOverview,
  type StaffRole,
  type StaffRoleConfiguration,
  type StaffStatus,
} from "@/services/staffApi";
import { resetStaffMfa } from "@/services/mfaApi";
import { useStepUp } from "@/components/admin/security/StepUpProvider";

import { useNoticeToast } from "@/components/ui/Toast";
/** What staff see: "Super Admin" (role key admin) and "Sub admin" (role key manager). */
export const ROLE_LABEL: Record<StaffRole, string> = { admin: "Super Admin", manager: "Sub admin" };

function dateLabel(value: string) {
  return new Date(value).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" });
}

export function RolesPage() {
  const { account } = useAuth();
  const stepUp = useStepUp();
  const confirm = useConfirm();
  const [overview, setOverview] = useState<StaffOverview | null>(null);
  const [configuration, setConfiguration] = useState<StaffRoleConfiguration | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<StaffRole>("manager");
  const [invitePermissions, setInvitePermissions] = useState<string[]>([]);
  const [delivery, setDelivery] = useState<InvitationDelivery | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useNoticeToast();
  const [editing, setEditing] = useState<string | null>(null);
  const [editPermissions, setEditPermissions] = useState<string[]>([]);

  const load = useCallback(async () => {
    const [staffData, roleData] = await Promise.all([fetchStaffOverview(), fetchStaffRoleConfiguration()]);
    setOverview(staffData);
    setConfiguration(roleData);
  }, []);

  useEffect(() => {
    load()
      .catch((requestError: unknown) => {
        setError(requestError instanceof Error ? requestError.message : "Staff could not be loaded.");
      })
      .finally(() => setLoading(false));
  }, [load]);

  const superAdminCount = useMemo(
    () => overview?.staff.filter((member) => member.role === "admin" && member.status === "active").length ?? 0,
    [overview],
  );

  /** Runs a change; true if it worked. */
  async function run(action: () => Promise<void>, success: string): Promise<boolean> {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await stepUp(action);
      setNotice(success);
      await load();
      return true;
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "That change didn't save.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function inviteStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDelivery(null);
    const worked = await run(async () => {
      const result = await createStaffInvitation({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        role,
        ...(role === "manager" ? { permissionCodes: invitePermissions } : {}),
      });
      setDelivery(result.delivery);
      setFullName("");
      setEmail("");
      setPhone("");
      setInvitePermissions([]);
    }, "Invitation sent.");
    if (worked) setInviteOpen(false);
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Team"
        title="Staff & roles"
        description="Super Admins can do everything. Sub admins can only do what you allow."
        action={
          <Button
            onClick={() => {
              setError("");
              setInviteOpen(true);
            }}
          >
            Invite staff
          </Button>
        }
      />

      {error && (
        <p className="rounded-md border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="rounded-md border border-success/30 bg-success/5 px-4 py-3 text-sm text-foreground" role="status">
          {notice}
          {delivery?.status === "sent" && " We emailed them a link to set up their account."}
        </p>
      )}
      {delivery?.status === "manual_link" && (
        <Card>
          <h2 className="font-semibold text-foreground">Send this link yourself</h2>
          <p className="mt-1 text-sm text-muted">
            The email didn&apos;t go out, so copy this link and send it to them (for example on WhatsApp). It works once,
            for 24 hours, and won&apos;t be shown again.
          </p>
          <a className="mt-3 block break-all text-sm font-medium text-brand-copper underline" href={delivery.invitationUrl}>
            {delivery.invitationUrl}
          </a>
        </Card>
      )}

      <Modal
        description="They get an email with a link to set up their account. The link works once, for 24 hours."
        onClose={() => setInviteOpen(false)}
        open={inviteOpen}
        size="xl"
        title="Invite staff"
      >
        <form className="grid gap-5" onSubmit={(event) => void inviteStaff(event)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input autoComplete="name" id="staff-full-name" label="Full name" maxLength={120} onChange={(event) => setFullName(event.target.value)} required value={fullName} />
            <Input autoComplete="email" id="staff-email" label="Email" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} />
            <Input autoComplete="tel" id="staff-phone" label="Phone" maxLength={32} onChange={(event) => setPhone(event.target.value)} required type="tel" value={phone} />
            <Select id="staff-role" label="Role" onChange={(event) => setRole(event.target.value as StaffRole)} value={role}>
              <option value="manager">Sub admin: only what you choose</option>
              <option value="admin">Super Admin: everything</option>
            </Select>
          </div>
          {role === "manager" && configuration && (
            <PermissionPicker
              configuration={configuration}
              disabled={saving}
              idPrefix="invite"
              onChange={setInvitePermissions}
              selected={invitePermissions}
            />
          )}
          {role === "admin" && (
            <p className="rounded-md border border-warning/30 bg-warning/5 px-3 py-2 text-sm text-foreground">
              A Super Admin can change settings, refund orders and manage all staff, including you. Only invite someone
              you fully trust.
            </p>
          )}
          {error && inviteOpen && <p className="text-sm text-danger" role="alert">{error}</p>}
          <div className="flex flex-wrap justify-end gap-3">
            <Button disabled={saving} onClick={() => setInviteOpen(false)} type="button" variant="outline">
              Cancel
            </Button>
            <Button disabled={saving} type="submit">
              {saving ? "Sending…" : "Send invitation"}
            </Button>
          </div>
        </form>
      </Modal>

      <section className="grid gap-4">
        <div>
          <h2 className="text-xl font-semibold text-foreground">Staff</h2>
          <p className="mt-1 text-sm text-muted">
            Disabling someone signs them out everywhere straight away. There must always be at least one active Super Admin.
          </p>
        </div>
        {loading ? (
          <Card><p aria-live="polite" className="text-sm text-muted">Loading staff…</p></Card>
        ) : !overview?.staff.length ? (
          <EmptyState description="Invite a sub admin to get started." title="No staff yet" />
        ) : (
          <div className="grid gap-3">
            {overview.staff.map((member) => {
              const isSub = member.role === "manager";
              const isEditing = editing === member.id;
              return (
                <Card className="grid gap-4" key={member.id}>
                  <div className="grid gap-4 sm:grid-cols-[1fr_auto_auto]">
                    <div>
                      <p className="flex flex-wrap items-center gap-2 font-semibold text-foreground">
                        {member.fullName}
                        <Badge tone={isSub ? "neutral" : "brand"}>{ROLE_LABEL[member.role]}</Badge>
                        {member.status === "disabled" && <Badge tone="danger">Disabled</Badge>}
                      </p>
                      <p className="text-sm text-muted">{member.email} · {member.phone}</p>
                      <p className="mt-1 text-xs text-muted">Added {dateLabel(member.createdAt)}</p>
                    </div>
                    <Select
                      aria-label={`Role for ${member.fullName}`}
                      disabled={saving || (member.role === "admin" && superAdminCount <= 1)}
                      id={`staff-role-${member.id}`}
                      label="Role"
                      onChange={async (event) => {
                        const nextRole = event.target.value as StaffRole;
                        if (nextRole === member.role) return;
                        const yes = await confirm(
                          nextRole === "admin"
                            ? {
                                title: `Make ${member.fullName} a Super Admin?`,
                                description: "They'll be able to do everything, including managing staff and refunds.",
                                confirmLabel: "Make Super Admin",
                              }
                            : {
                                title: `Make ${member.fullName} a sub admin?`,
                                description: "They'll lose all access until you choose what they can do.",
                                confirmLabel: "Make sub admin",
                              },
                        );
                        if (!yes) return;
                        void run(() => updateStaffRole(member.id, nextRole), `${member.fullName} is now a ${ROLE_LABEL[nextRole]}.`);
                      }}
                      value={member.role}
                    >
                      <option value="manager">Sub admin</option>
                      <option value="admin">Super Admin</option>
                    </Select>
                    <Select
                      aria-label={`Status for ${member.fullName}`}
                      disabled={saving || member.id === account?.id || (member.role === "admin" && superAdminCount <= 1)}
                      id={`staff-status-${member.id}`}
                      label="Status"
                      onChange={(event) => {
                        const nextStatus = event.target.value as StaffStatus;
                        if (nextStatus === member.status) return;
                        void run(
                          () => updateStaffStatus(member.id, nextStatus),
                          nextStatus === "disabled"
                            ? `${member.fullName} is disabled and has been signed out everywhere.`
                            : `${member.fullName} is active again.`,
                        );
                      }}
                      value={member.status}
                    >
                      <option value="active">Active</option>
                      <option value="disabled">Disabled</option>
                    </Select>
                  </div>

                  {isSub ? (
                    <div className="border-t border-border pt-3">
                      {isEditing && configuration ? (
                        <div className="grid gap-4">
                          <PermissionPicker
                            configuration={configuration}
                            disabled={saving}
                            idPrefix={`edit-${member.id}`}
                            onChange={setEditPermissions}
                            selected={editPermissions}
                          />
                          <div className="flex flex-wrap gap-3">
                            <Button
                              disabled={saving}
                              onClick={() =>
                                void run(async () => {
                                  await updateStaffPermissions(member.id, editPermissions);
                                  setEditing(null);
                                }, `${member.fullName}'s permissions were saved.`)
                              }
                            >
                              Save permissions
                            </Button>
                            <Button onClick={() => setEditing(null)} variant="outline">Cancel</Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <p className="max-w-3xl text-sm text-muted">
                            {member.permissions.length === 0
                              ? "No permissions yet: this person can sign in but can't use any admin section."
                              : `Can: ${member.permissions.map(permissionLabel).join(", ")}.`}
                          </p>
                          <Button
                            disabled={saving}
                            onClick={() => {
                              setEditing(member.id);
                              setEditPermissions(member.permissions);
                            }}
                            variant="outline"
                          >
                            Edit permissions
                          </Button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="border-t border-border pt-3 text-sm text-muted">
                      Every permission, including staff, settings, reviews and refunds.
                    </p>
                  )}
                  {member.id !== account?.id && (
                    <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3 text-xs text-muted">
                      <span>Lost their phone?</span>
                      <button
                        className="font-semibold text-foreground underline underline-offset-2 hover:text-brand-copper disabled:opacity-50"
                        disabled={saving}
                        onClick={async () => {
                          const yes = await confirm({
                            title: `Reset two-step login for ${member.fullName}?`,
                            description: "Their app code and PIN stop working. They sign in with their password, set a new PIN, and turn two-step login on again if they want it.",
                            confirmLabel: "Reset",
                          });
                          if (!yes) return;
                          void run(() => resetStaffMfa(member.id), `Two-step login was reset for ${member.fullName}. They've been emailed.`);
                        }}
                        type="button"
                      >
                        Reset two-step login
                      </button>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section className="grid gap-4">
        <div>
          <h2 className="text-xl font-semibold text-foreground">Invitations waiting</h2>
          <p className="mt-1 text-sm text-muted">Invitations nobody has accepted yet. They expire after 24 hours.</p>
        </div>
        {loading ? (
          <Card><p aria-live="polite" className="text-sm text-muted">Loading invitations…</p></Card>
        ) : !overview?.invitations.length ? (
          <EmptyState description="Invitations show here until they're used or expire." title="No invitations waiting" />
        ) : (
          <div className="grid gap-3">
            {overview.invitations.map((invitation) => (
              <Card className="flex flex-wrap items-center justify-between gap-4" key={invitation.id}>
                <div>
                  <p className="font-semibold text-foreground">{invitation.fullName}</p>
                  <p className="text-sm text-muted">{invitation.email} · {ROLE_LABEL[invitation.role]}</p>
                  <p className="text-xs text-muted">Expires {dateLabel(invitation.expiresAt)}</p>
                </div>
                <Button
                  disabled={saving}
                  onClick={() => void run(() => revokeStaffInvitation(invitation.id), `Invitation for ${invitation.email} cancelled.`)}
                  variant="outline"
                >
                  Cancel invitation
                </Button>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
