# Attraction by Vera — Admin Contributor Handover

This document describes the repository. It is
an implementation handover, not authorization to change the customer
storefront or introduce production services.

## Project overview

Attraction by Vera is one Next.js application with separate customer and admin
route sections. The current stack is Next.js 16.4.0 App Router, React 19.3.0,
TypeScript 5.9.3, and Tailwind CSS 4.3.3. The lockfile is `package-lock.json`;

The active source tree is organized as follows:

```text
src/
  app/
    (store)/                 Customer-facing routes and their layout
    admin/                   Admin layout and current dashboard placeholder
    globals.css              Shared design tokens and global styles
    layout.tsx               Root document, font and metadata
  components/
    admin/layout/             Admin shell
    shared/                   Cross-area icon component
    storefront/               Customer-only page and layout components
    ui/                       Reusable shared UI primitives
  context/                    Storefront state provider
  data/                       Product, category and store-contact data
  lib/                        Currency and order-pricing utilities
  services/                   Empty placeholder; no service implementation
  types/                      Shared product, cart, order, category and address types
public/assets/                Brand and product images used by the app
doc/
  Attractions_by_Vera_Project_Documentation.pdf
  asset-abv/                  Supplied visual references and original assets
```

The production PDF describes a prototype-first frontend and distinguishes it
from future production services. The current storefront and admin remain
frontend prototypes that use local data and simulated interactions. Backend
planning is now documented separately in
[BACKEND_REQUIREMENTS.md](./BACKEND_REQUIREMENTS.md): the planned backend is a
separate Express API with PostgreSQL, not a full-stack replacement for this
Next.js application. This handover describes the existing frontend; backend
implementation and frontend integration should follow the requirements
document and be coordinated rather than inferred from the prototype state.
The checked-in reference images under `doc/asset-abv/` are customer-facing
screens; no admin-specific screenshot was present in the inspected reference
directory. Use the existing admin shell as the current admin visual baseline
and coordinate before introducing a substantially different design direction.
The current division of responsibility is:

- Storefront contributor: customer routes, customer components and customer
  flows.
- Admin contributor: implement admin pages and local management interactions
  within the existing `/admin` section and shell.
  `src/app/admin/` tree and use the existing shell and reusable components.
- Do not independently redesign or replace the storefront's product, category,
  order, customer, state, or persistence architecture. Coordinate any change
  that would make admin data shared with or alter storefront behavior.
- Keep independent admin-only mock data, types, and state separate unless a
  shared-data change is explicitly approved.

## Existing admin implementation

### Implemented files and route

| File | Existing behavior |
| --- | --- |
| `src/app/admin/layout.tsx` | Wraps every `/admin` descendant in the existing `AdminShell`. Keep this as the one admin layout. |
| `src/app/admin/page.tsx` | The only implemented admin page. It is a placeholder titled “Dashboard shell” and uses the shared `PageHeading` and `EmptyState`. |
| `src/components/admin/layout/AdminShell.tsx` | Responsive desktop sidebar, mobile navigation drawer, sticky header, active-link styling, skip link and main content region. The sidebar and header are implemented in this file; they are not separate exported components. |
| `src/app/admin/.gitkeep` | Placeholder file in the admin route directory. |
| `src/components/admin/.gitkeep` | Placeholder file in the admin component directory. |

The shell sidebar currently links to:

- `/admin` — Dashboard
- `/admin/products` — Products
- `/admin/categories` — Categories
- `/admin/inventory` — Inventory
- `/admin/orders` — Orders
- `/admin/customers` — Customers
- `/admin/payments` — Payments
- `/admin/coupons` — Coupons
- `/admin/promotions` — Promotions
- `/admin/reviews` — Reviews
- `/admin/reports` — Reports
- `/admin/roles` — Roles
- `/admin/settings` — Settings

Only `/admin` currently has a page file. The other links do not yet have
implemented route pages. The shell header displays the active section name,
the existing “Prototype · Mock data” label and a decorative admin profile
icon.

There are no admin-specific tables, dialogs, forms, mock-data modules,
services, or tests yet. Shared UI primitives exist (section 5), but there is
no shared table or dialog component.

## Admin contributor's responsibilities

Implement the documented admin experience using local mock data and simulated
client-side interactions. The dashboard should summarize data from the same
admin-side mock records used by its management pages, not unrelated invented
statistics.

Create the following pages inside `src/app/admin/`; they will inherit the
existing `src/app/admin/layout.tsx` automatically:

| Route | Required view and behavior |
| --- | --- |
| `/admin` | Replace the placeholder with overview statistics: sales, order, customer and product counts; recent orders; best sellers; low-stock products; and a sales-trend view, as required by the PDF. Label values as local management data where needed; do not imply production sales. |
| `/admin/products` | Searchable/filterable product list; open a product; create, edit, archive, publish/unpublish, set price, assign category and manage variants. Use `/admin/products/new` and `/admin/products/[id]` for create/detail/edit routes where appropriate, as documented. |
| `/admin/categories` | Category management using the existing category list. The PDF requires category management and category assignment, but does not specify detailed category fields or deletion rules; keep those simple and coordinate any schema or storefront behavior changes. |
| `/admin/inventory` | Show stock and low-stock items and allow local stock adjustments. Stock currently does not exist in the shared product/variant types; agree on a compatible model before adding or changing it. |
| `/admin/orders` | Search/filter orders, show payment and delivery information, open `/admin/orders/[id]`, and allow supported status changes. Respect the current order statuses and payment limitations described in section 7. |
| `/admin/customers` | Customer list and `/admin/customers/[id]` details using only available mock or current-session data. The PDF lists name, email, phone, order count, total order value and account creation date as possible fields; several are not currently represented. Do not invent real customer accounts or durable PII. |
| `/admin/payments` | At most display the payment selection/status available on local orders. The current app does not process payments; do not integrate a payment service or present a payment as completed. |
| `/admin/coupons` and `/admin/promotions` | Add simple local management views because these sections appear in the PDF and shell navigation. The PDF does not define coupon rules, discount stacking, scheduling, eligibility or storefront application behavior. Coordinate any such business rules; do not change checkout pricing or invent a complex promotion engine. |
| `/admin/reviews` | Provide a view for review records only if a suitable mock model is agreed. There are no review records in current data; product ratings are static product fields. Do not present fabricated customer reviews as genuine. |
| `/admin/reports` | Derive basic summaries/charts from the available local admin records. The PDF mentions reports but does not define report formats or metrics beyond dashboard summaries. |
| `/admin/roles` | A read-only or editable role-management presentation may use the PDF's CUSTOMER, MANAGER and ADMIN examples. The final permissions matrix is explicitly unresolved; no role may provide real access control in this frontend. |
| `/admin/settings` | A restrained settings view. The PDF names settings but does not specify settings fields or behavior; coordinate before adding business rules, credentials or integration configuration. 



## Files must not modify

### Storefront-owned files

Do not rewrite, delete, rename, move or restructure these without explicit
approval from the storefront owner:

- `src/app/(store)/**` — all customer routes, route pages and the customer
  route-group layout. Current routes include the homepage, shop, product
  details, cart, wishlist, checkout, order confirmation, login, registration,
  account overview, profile, address book, order history, order tracking,
  cancellations, About and Contact.

### Shared files — coordinate before editing
Discuss changes
before editing and keep them backward-compatible with the storefront:

- Global app shell and CSS: `src/app/layout.tsx`,
  `src/app/globals.css`, `next.config.ts`, `tsconfig.json`.
- Shared UI: `src/components/ui/**` and `src/components/shared/Icon.tsx`.
- Shared data: `src/data/products.ts`, `src/data/categories.ts`.
- Shared types: `src/types/**`.
- Shared utilities: `src/lib/**`.
- Package manifests and lockfile: `package.json`, `package-lock.json`.
- Shared brand assets: `public/assets/**`.

## Reuse Files and components

### Layout and routing

Every admin page should be a child of the existing `src/app/admin/layout.tsx`.
That layout already applies `AdminShell` from
`src/components/admin/layout/AdminShell.tsx`; page components should render
only their route content. Do not add nested copies of the shell, sidebar,
header, navigation or global admin layout.

The sidebar's `navigationGroups` already contains links for the named admin
sections. Keep the current routes and active navigation behavior. If a link
needs adjustment, coordinate the single edit to `AdminShell.tsx` rather than
adding another navigation system.

Use semantic HTML tables for tabular management views. There is no existing
table, dialog, confirmation-modal, pagination, toast, or admin form component.

### Route-to-layout/component mapping

| Admin route | Layout and suggested reuse |
| --- | --- |
| `/admin` | Existing `AdminShell`; `PageHeading`, `Card`, `Badge` and any simple admin-scoped statistic/chart components. |
| `/admin/products`, `/admin/products/new`, `/admin/products/[id]` | Existing `AdminShell`; shared `PageHeading`, `Button`, `Input`, `Select`, `Textarea`, `Card`, `Badge`, `EmptyState`; admin-scoped product form/list components as needed. |
| `/admin/categories` | Existing `AdminShell`; shared list/form primitives and the existing category data/type after coordination. |
| `/admin/inventory` | Existing `AdminShell`; shared `PageHeading`, `Card`, `Badge`, `Input`/`Select`; coordinate stock model first. |
| `/admin/orders`, `/admin/orders/[id]` | Existing `AdminShell`; shared `Badge`, `Button`, `Card`, `Input`/`Select`, `EmptyState`; coordinate `MockOrder` changes and shared persistence first. |
| `/admin/customers`, `/admin/customers/[id]` | Existing `AdminShell`; shared table primitives only; agree on customer data source and privacy boundaries first. |
| `/admin/payments`, `/admin/coupons`, `/admin/promotions`, `/admin/reviews`, `/admin/reports`, `/admin/roles`, `/admin/settings` | Existing `AdminShell`; reuse the same shared primitives. Build only the minimum documented local views and do not add duplicate UI libraries or unsupported business rules. |

## Integration rules

The admin implementation must:

1. Remain inside this repository and the current Next.js App Router project.
2. Use the existing `/admin` route section, `AdminShell`, brand assets,
   design tokens and shared UI.
3. Preserve all storefront-owned files and tested storefront flows.
4. Follow existing TypeScript, component naming, Tailwind and accessibility
   conventions.
5. Reuse shared data types and utilities where compatible; coordinate before
   changing a shared contract.
6. Use local mock data/state only. Do not add PostgreSQL, Supabase, Prisma,
   Express, production APIs, real payments, real authentication, or external
   authorization.
7. Avoid dependencies and duplicate layouts, routes, sidebars or primitives.
8. Keep all admin pages under `/admin`; keep customer pages under

### Existing state boundaries

`StorefrontStateProvider` in `src/context/StorefrontState.tsx` wraps only the
`(store)` route group through `src/app/(store)/layout.tsx`. The admin layout
does not use this provider. Consequently, the admin currently has no shared
React state or direct provider access to storefront orders.

The storefront saves cart items, wishlist IDs and orders in localStorage under
the key `abv-storefront-state`. It validates loaded structures against current
product IDs. `createOrder` creates a local order and clears the cart.
`updateOrderStatus` permits only a transition from `processing` to `delivered`
or `cancelled`; delivered/cancelled orders cannot be changed again.

Order customer contact/address information is deliberately stripped from the
persisted `safeOrders` shape. It may exist on the in-memory order during the
current app session, but is absent after a reload. The admin must not assume
that saved orders contain customer names, addresses, email or phone.
Addresses are held in provider memory and are not persisted. The profile form
uses page-local state and is also not persisted. No customer directory or
account-creation records currently exist.

## Implementation sequence

1. Pull the latest committed base, inspect this handover and verify the
   existing `/admin` shell; make no storefront edits.

## Acceptance criteria

Before integration, verify that:

- `/admin` and every implemented admin route render inside the existing
  `AdminShell`, with correct active navigation and responsive layout.
- Every sidebar link that is presented as available has a corresponding
  implemented route; documented detail routes use the documented URL shapes.
- Existing `AdminShell`, shared UI, brand assets, shared data and utilities
  are reused where appropriate.