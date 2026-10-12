"use client";

import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { PageHeading } from "@/components/ui/PageHeading";
import { DataTable } from "@/components/admin/ui/DataTable";
import { DataNotice } from "@/components/admin/ui/DataNotice";
import { useAdminState } from "@/context/AdminState";

const NOT_IMPLEMENTED = [
  "No permission checkboxes and no save action — the matrix these areas hint at was never agreed.",
  "No sign-in, session, or impersonation control — this app has no authentication to bypass or assume.",
  "No route guarding — opening /admin, /admin/products, or any other page here is not restricted by a role.",
];

export function RolesPage() {
  const { roles } = useAdminState();
  const listedMembers = roles.reduce((sum, role) => sum + role.memberCount, 0);

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Insights & setup"
        title="Roles"
        description="The three example roles named in the project documentation, presented read-only with the management areas each one is said to cover."
      />

      <DataNotice tone="warning">
        The permissions matrix is explicitly unresolved, so no role here provides real access
        control in this frontend. Nothing on this page gates a route, a button, or a sign-in —
        <strong> this prototype has no authentication at all</strong>, and these records do not
        restrict access to <code className="rounded bg-white/60 px-1 py-0.5 text-xs">/admin</code>{" "}
        or any other page. Treat this as a catalogue of role names, not as security.
      </DataNotice>

      <DataTable
        caption="Seeded role records, presented read-only"
        columns={[
          {
            id: "role",
            header: "Role",
            render: (role) => (
              <div className="min-w-0">
                <p className="font-semibold tracking-wide text-foreground">{role.name}</p>
                <p className="text-xs text-muted">{role.id}</p>
              </div>
            ),
          },
          {
            id: "summary",
            header: "Summary",
            cellClass: "max-w-[22rem] text-muted",
            render: (role) => role.summary,
          },
          {
            id: "members",
            header: "Member count",
            cellClass: "tabular-nums",
            render: (role) => (
              <span className="font-semibold text-foreground">{role.memberCount}</span>
            ),
          },
          {
            id: "areas",
            header: "Areas named for this role",
            render: (role) => (
              <ul className="flex flex-wrap gap-2">
                {role.areas.map((area) => (
                  <li key={area}>
                    <Badge tone="brand">{area}</Badge>
                  </li>
                ))}
              </ul>
            ),
          },
        ]}
        footer={
          <tr>
            <td className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-muted">
              Totals
            </td>
            <td className="px-4 py-3 text-muted">
              {roles.length} seeded role records
            </td>
            <td className="px-4 py-3 tabular-nums text-muted">{listedMembers}</td>
            <td className="px-4 py-3 text-muted">
              Area labels are descriptive text on the record; none is enforced.
            </td>
          </tr>
        }
        rowKey={(role) => role.id}
        rows={roles}
      />

      <Card>
        <h2 className="text-lg font-semibold text-foreground">Where the numbers come from</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Each role above is one seeded record in the admin marketing data module.{" "}
          <strong>memberCount is a value written on that record</strong>, not a count of stored
          accounts: the customer directory carries no role field, so no member list can be derived
          from it. The area badges repeat the documentation&rsquo;s examples rather than a
          permissions table, because that table does not exist yet.
        </p>
      </Card>

      <Card>
        <h2 className="text-lg font-semibold text-foreground">What this page is not</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Role management is read-only until the permissions matrix is settled upstream. The
          following are deliberately absent:
        </p>
        <ul className="mt-4 grid gap-3">
          {NOT_IMPLEMENTED.map((item) => (
            <li
              className="rounded-md border border-border bg-surface-subtle px-4 py-3 text-sm leading-6 text-muted"
              key={item}
            >
              {item}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
