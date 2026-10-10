# Attraction by Vera — Admin Contributor Handover

This document describes the repository. It is
an implementation handover, not authorization to change the customer
storefront or introduce production services.

## 1. Project overview

Attraction by Vera is one Next.js application with separate customer and admin
route sections. The current stack is Next.js 16.4.0 App Router, React 19.3.0,
TypeScript 5.9.3, and Tailwind CSS 4.3.3. The lockfile is `package-lock.json`;
Node 20.20.0 and npm 10.9.1 were present during this inspection.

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
from future production services. The approved work for this repository remains
frontend-only: use local data and simulated interactions; do not add a
database, payment provider, authentication provider, or separate backend.
The checked-in reference images under `doc/asset-abv/` are customer-facing
screens; no admin-specific screenshot was present in the inspected reference
directory. Use the existing admin shell as the current admin visual baseline
and coordinate before introducing a substantially different design direction.
The current division of responsibility is:

- Storefront contributor: customer routes, customer components and customer
  flows. Those files are protected as detailed in section 4.
- Admin contributor: implement admin pages and local management interactions
  within the existing `/admin` section and shell.
- Admin work may begin now: add admin route pages beneath the existing
  `src/app/admin/` tree and use the existing shell and reusable components.
- Do not independently redesign or replace the storefront's product, category,
  order, customer, state, or persistence architecture. Coordinate any change
  that would make admin data shared with or alter storefront behavior.

### Pre-implementation checklist

Before writing admin features, the contributor should:

- Inspect the latest committed repository and confirm the agreed base commit;
  do not rely on uncommitted files in another contributor's working tree.
- Create and work on a dedicated feature branch from that base.
- Read this handover and inspect the current admin shell, shared types/data,
  and storefront state boundaries.
- Confirm with the storefront owner any decision that changes shared product
  data, categories, order state, persistence, or customer information.
- Keep independent admin-only mock data, types, and state separate unless a
  shared-data change is explicitly approved.

## 2. Existing admin implementation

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
icon. The profile is not a login, and the shell provides no authentication,
authorization or security boundary.

There are no admin-specific tables, dialogs, forms, mock-data modules,
services, or tests yet. Shared UI primitives exist (section 5), but there is
no shared table or dialog component.

## 3. Admin contributor's responsibilities

Implement the documented admin experience using local mock data and simulated
client-side interactions. The PDF sections “Admin Routes,” “Admin Dashboard,”
“Admin Product Management,” “Admin Order Management,” “Admin Customer
Management,” “Roles and Permissions,” and “Prototype Acceptance Criteria”
are the source of scope. The dashboard should summarize data from the same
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
| `/admin/settings` | A restrained settings view. The PDF names settings but does not specify settings fields or behavior; coordinate before adding business rules, credentials or integration configuration. |

The admin route list in the PDF also names `/admin/products/new`,
`/admin/products/[id]`, `/admin/orders/[id]`, and `/admin/customers/[id]`.
Use those documented URL shapes, not a second admin app or a different route
group. The PDF describes image upload as a product capability, but no upload
service exists: for this phase use the existing local assets or a clearly
local-only image selection/preview, and do not claim to upload or store files
remotely.

The PDF's initial admin acceptance list is dashboard statistics, products,
orders, customers, changing a mock order status, and adding/editing mock
products. The other listed admin sections are in the wider production scope
and in the existing navigation; clarify priorities with the project owner if
the available time does not cover all of them. Do not omit or silently redefine
a documented section.

### Admin scope by data readiness

The contributor may implement admin page structure and interactions in
parallel with these data decisions, provided they use the existing shell and
shared UI and keep any new state admin-specific.

#### 1. Can be built immediately with existing data and types

- Admin route pages, forms, tables, filters, empty states and local interaction
  patterns under `src/app/admin/`, using the existing `AdminShell` and shared
  UI components.
- A read-only product catalogue view, product detail presentation, and basic
  search/filtering from `src/data/products.ts` and `src/types/product.ts`.
- A read-only category listing and category labels from
  `src/data/categories.ts` and `src/types/category.ts`.
- Dashboard product/category counts derived from those existing collections.
  These counts are catalogue counts only; do not present them as stock,
  sales, or business-performance metrics.
- Admin view-models and status presentation that use the existing
  `CartItem`, `MockOrder`, `OrderItem`, `OrderStatus`, and checkout types,
  along with `formatNaira`, shared `Badge`, `Button`, `Input`, `Card`,
  `Container`, `EmptyState`, and `PageHeading`.

Existing types can shape a view, but the admin route currently has no access
to the storefront provider and there is no admin order/customer collection.
Do not imply that typed views are already connected to live storefront
records.

#### 2. Needs new admin-specific mock data or types

Keep these additions isolated from storefront data contracts, for example in
new admin-scoped modules under `src/data/admin/` and
`src/components/admin/`. These directories do not currently contain mock
data or management models. Do not put admin-only types into the shared
`src/types/` tree without owner coordination.

- Representative admin order records and dashboard/reports fixtures for
  recent orders, sales summaries, best sellers, trends and payment/delivery
  displays. Use the existing order types when they accurately fit; add
  admin-only fixture data separately.
- Inventory records, stock quantities and low-stock thresholds; none exist
  in current product or variant types.
- Admin customer fixtures and fields not derivable from safe persisted orders,
  such as account-creation date. Clearly label invented records as management
  sample data, not actual store customers.
- Reviews as records; current products contain only static rating and review
  count.
- Coupon and promotion management records, plus any minimal roles/settings
  presentation. Their detailed rules and schemas are unspecified.
- Local editable product records for forms and demonstrations. They may start
  from copies of the existing products, but mutations must remain isolated
  from storefront imports until the owner approves a shared data contract.

#### 3. Requires coordination with the storefront owner first

- Making admin product edits, publishing/archive changes, price changes,
  variants, or stock changes update products displayed by the storefront.
  The storefront currently imports static product data; there is no shared
  mutable catalogue service.
- Adding/removing/renaming categories, or changing category identifiers and
  assignments that storefront routes, filters, or products depend on.
- Reading or changing actual storefront orders across routes, changing the
  order status transition rules, or sharing persistence. The admin layout does
  not use `StorefrontStateProvider`; directly editing the storefront's
  localStorage contract is not an approved integration.
- Accessing, persisting, or exposing customer names, emails, phone numbers,
  addresses, account records, or other customer information. Safe persisted
  orders intentionally omit checkout contact/address details; address and
  profile pages are not durable customer records.
- Replacing or redesigning the storefront's product/data/state/persistence
  architecture, changing shared product/category/order types, or modifying
  protected storefront files.
- Introducing coupon/promotion rules that alter storefront prices or checkout,
  or any payment, delivery, authentication, or authorization behavior.

Until a decision is approved, build against isolated admin fixtures and keep
admin actions scoped to those fixtures. Coordination is required before
turning a standalone admin view into a cross-area shared data flow.

## 4. Files the contributor must not modify

### Storefront-owned files

Do not rewrite, delete, rename, move or restructure these without explicit
approval from the storefront owner:

- `src/app/(store)/**` — all customer routes, route pages and the customer
  route-group layout. Current routes include the homepage, shop, product
  details, cart, wishlist, checkout, order confirmation, login, registration,
  account overview, profile, address book, order history, order tracking,
  cancellations, About and Contact.
- `src/components/storefront/**` — storefront header/footer, homepage,
  catalog, product, cart, wishlist, checkout, auth, account and informational
  page components.
- `src/data/store-contact.ts` — storefront contact data.
- `src/app/not-found.tsx` and
  `src/components/storefront/pages/NotFoundPage.tsx` — the custom 404 experience
  uses the storefront shell.

`src/context/StorefrontState.tsx` is currently the customer application's
state provider and is protected from unilateral changes. It is also a
potential integration surface for shared order behavior; any change needed
for admin/storefront synchronization requires prior agreement with the
storefront owner.

Preserve `doc/Attractions_by_Vera_Project_Documentation.pdf`,
`doc/asset-abv/**`, and the supplied files in `public/assets/**`. Do not
overwrite, remove, rename or distort official brand/product assets.

### Shared files — coordinate before editing

These files are not exclusively owned by either contributor. Discuss changes
before editing and keep them backward-compatible with the storefront:

- Global app shell and CSS: `src/app/layout.tsx`,
  `src/app/globals.css`, `next.config.ts`, `tsconfig.json`.
- Shared UI: `src/components/ui/**` and `src/components/shared/Icon.tsx`.
- Shared data: `src/data/products.ts`, `src/data/categories.ts`.
- Shared types: `src/types/**`.
- Shared utilities: `src/lib/**`.
- Package manifests and lockfile: `package.json`, `package-lock.json`.
- Shared brand assets: `public/assets/**`.

Do not classify the customer state provider as an admin-owned convenience:
changes to its schema or persistence can break cart, wishlist, checkout,
orders or account flows.

## 5. Files and components the contributor should reuse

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

### Shared UI available to admin pages

- `src/components/ui/Button.tsx` — typed `Button`, `ButtonLink`, and primary,
  secondary and outline variants.
- `src/components/ui/Input.tsx` — labeled `Input`, `Select` and `Textarea`.
- `src/components/ui/Card.tsx` — shared bordered section/card.
- `src/components/ui/Badge.tsx` — neutral, brand, success, warning and danger
  status tones.
- `src/components/ui/EmptyState.tsx` — empty/list states with optional action.
- `src/components/ui/Container.tsx` — standard and wide content widths.
- `src/components/ui/PageHeading.tsx` — consistent page title, eyebrow,
  description and action.
- `src/components/shared/Icon.tsx` — shared icon set used by the shell.

Use semantic HTML tables for tabular management views. There is no existing
table, dialog, confirmation-modal, pagination, toast, or admin form component.
Do not imply one exists. If a repeated admin-only pattern emerges, keep its
component admin-scoped; propose a shared component only after coordination.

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

## 6. Integration rules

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
   `src/app/(store)/`.
9. Treat the dashboard as a demonstration interface, not a secure admin
   system. A hidden route or simulated login does not protect data.
10. Surface failures clearly; do not silently pretend a local action created
    a server record, uploaded an image or contacted a customer.

## 7. Data and functionality

### Existing reusable data and utilities

- `src/data/products.ts` exports four products. Their shape is
  `src/types/product.ts`: `id`, `name`, `slug`, `description`, `categoryId`,
  `price`, optional `compareAtPrice`, one `image` and `imageAlt`, static
  `rating`/`reviewCount`, variant groups containing option strings, and
  optional `featured`/`isNew`.
- `src/data/categories.ts` exports six categories typed by
  `src/types/category.ts`.
- `src/types/cart.ts` defines product ID, quantity, selected variant values
  and cart key.
- `src/types/order.ts` defines `MockOrder`, order items, checkout details and
  the statuses `processing`, `delivered`, `cancelled`. A local order stores a
  selected payment method and `paymentStatus: "not-processed"`.
- `src/lib/currency.ts` formats prices as NGN. `src/lib/order-pricing.ts`
  calculates subtotals from product data and defines a flat
  `SAMPLE_DELIVERY_FEE` of NGN 2,500.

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

### Integration decisions requiring coordination

- Whether admin edits to a product/category should update the customer
  storefront's imported static arrays now, or use separate admin-managed
  records. Static imports are not a shared mutable store.
- How to represent product status, multiple images, SKU, variants with
  per-option price and stock, timestamps, and archived products. The current
  `Product` type does not contain the product-management fields required by
  the PDF; current variants are option-name/option-string groups only.
- How stock quantities and low-stock thresholds should be modeled.
- Whether and how order status changes should be reflected across the
  storefront and admin. Directly writing the storefront localStorage key can
  overwrite another area or violate its validation; agree on one storage
  contract/service before sharing mutations.
- Whether customer information is intentionally unavailable to admin in this
  phase. Do not weaken the order PII omission or invent persistent customer
  records without approval.
- The exact category, coupon, promotion, review, report and settings fields
  and business rules; these are not detailed in the current data or the PDF.
- The final roles/permissions matrix. The PDF gives example roles but says
  permissions require agreement before production; the current frontend
  cannot enforce authorization.

Keep order/payment labels accurate: the existing storefront payment status
is “not processed,” and there is no payment provider, shipping service,
customer authentication, inventory service or backend API.

## 8. Git collaboration workflow

The repository was on branch `main`, tracking `origin/main`, at
`ec41640` (“Customer accounts milestone complete”) during inspection. The
worktree was **not clean**: customer-facing wording and the About, Contact and
404 work were modified or untracked, and the handover document itself is being
added now. These local changes are not available to a contributor who only
pulls from GitHub.

Recommended workflow:

1. The storefront owner reviews, commits and pushes the current storefront
   work and this handover to the agreed base branch before inviting the
   contributor to branch from it. Do not ask the contributor to use an
   uncommitted shared working directory.
2. The admin contributor pulls the agreed latest base branch and creates a
   dedicated branch such as `feature/admin-dashboard`; do not commit directly
   to `main`.
3. Keep commits focused on admin files. If a shared-file change is needed,
   discuss it first, include only the agreed change and explain its storefront
   impact in the pull request.
4. Push the feature branch and open a pull request into the agreed base
   branch. Include route coverage, local-data behavior, limitations and
   verification results.
5. Review the changed-file list before merging. Reject accidental edits to
   protected storefront files, unapproved dependency/lockfile changes, or
   claims of real auth/payment/security.
6. Resolve conflicts by comparing both sides and preserving both intended
   changes. Do not accept a blanket “ours/theirs” resolution for shared
   components, types, CSS or package files. Re-run checks after resolving.
7. Merge only after the acceptance criteria pass and the storefront owner
   approves shared-contract changes.

There is no `test` or `lint` script in `package.json` and no test/spec files
were found at inspection. Current project checks are `npx tsc --noEmit` and
`npm run build`.

## 9. Implementation sequence

1. Pull the latest committed base, inspect this handover and verify the
   existing `/admin` shell; make no storefront edits.
2. Agree with the storefront owner on product/category/order/customer data
   shapes, local persistence boundaries and the explicitly unresolved
   management rules in section 7.
3. Add the dashboard page content at `/admin` inside the existing shell, using
   derived local data and avoiding fabricated production metrics.
4. Add product/category views and create/edit/detail flows; keep any schema
   extension backward-compatible with the storefront and add representative
   local data only where required.
5. Add inventory and order list/detail/status flows; coordinate order
   persistence and only allow agreed status transitions.
6. Add customer views only for approved available fields; respect missing or
   intentionally unpersisted PII.
7. Add the remaining documented sections (payments, promotions, coupons,
   reviews, reports, roles, settings) using simple local interactions and
   only agreed rules.
8. Test search, filters, sort, detail navigation, validation, create/edit,
   archive/publish, stock/status actions, empty states and mobile navigation.
9. Run `npx tsc --noEmit` and `npm run build`, inspect the final diff for
   protected-file or dependency changes, and submit a pull request for review.
10. After merge, run the storefront's key customer flows as regression checks.

## 10. Acceptance criteria

Before integration, verify that:

- `/admin` and every implemented admin route render inside the existing
  `AdminShell`, with correct active navigation and responsive layout.
- Every sidebar link that is presented as available has a corresponding
  implemented route; documented detail routes use the documented URL shapes.
- Existing `AdminShell`, shared UI, brand assets, shared data and utilities
  are reused where appropriate.
- No duplicate admin layout, sidebar, header, navigation system, page route,
  or shared UI primitive has been introduced.
- Admin mock actions work as stated and do not imply real server, payment,
  upload, delivery, authentication or authorization behavior.
- Product, category, stock, order and customer data decisions are agreed and
  do not break the storefront state or PII boundaries.
- No protected storefront file was changed without explicit approval; shared
  changes are coordinated and documented.
- `npx tsc --noEmit` passes.
- `npm run build` passes.
- The existing customer storefront and its browsing, cart, wishlist,
  checkout, order, tracking, cancellation and account flows remain functional.
- The pull request and changed-file list are reviewed and approved before
  merge.
