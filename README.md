# Attractions by Vera

A full e-commerce platform for **Attractions by Vera**, a Nigerian fashion and lifestyle brand. It has two parts: a customer storefront for shopping, and an admin back office for running the store, covering products, inventory, orders, payments, refunds, promotions and staff.

**Live demo:** https://abv-two.vercel.app

![Attractions by Vera storefront](docs/screenshots/abv-hero.png)

## Features

**Storefront**
- Shop, categories, search and filters, and product pages with variant selection (size, colour and so on)
- Cart, wishlist and stock alerts when an item is back in stock
- Checkout with **Paystack** card payments or bank transfer, plus payment verification and order confirmation
- Customer account: orders, reporting a problem with an order, cancellations, saved addresses, product reviews with photos, and email preferences
- Account security: email verification, password reset, a transaction PIN, and a list of signed-in devices that can be signed out remotely

**Admin back office**
- Dashboard with sales insights and reports
- Products, variants and variant pricing, categories and inventory
- Orders, order problems, delivery and cancellations
- Payments: card payments, manual bank-transfer approval and a refund workflow
- Coupons, promotions and product discounts
- Customers, reviews and messages
- Finance overview
- Staff invitations, **roles and permissions**, and **multi-factor authentication (MFA)** for staff accounts

## Tech stack

Next.js (App Router) · React · TypeScript · Tailwind CSS 4

The frontend talks to a separate REST backend through a typed service layer (`src/services/*Api.ts`). GitHub Actions runs a type check and a production build on every push and pull request.

## Run it locally

You need Node.js 22 (see `.nvmrc`).

```bash
git clone https://github.com/MaryAMsendoo/abv.git
cd abv
npm install
cp .env.example .env.local   # then fill in your values
npm run dev
```

| Variable | Purpose |
|---|---|
| `BACKEND_URL` | Base URL of the backend API |
| `NEXT_PUBLIC_SITE_URL` | Public address of the site (optional) |

Open http://localhost:3000. The admin area is at `/admin`.

## Project structure

```
src/
  app/(store)/   customer storefront routes
  app/admin/     admin back-office routes
  app/staff/     staff invitation acceptance
  components/    storefront/, admin/, shared/ and ui/ components
  services/      typed API clients (catalog, orders, refunds, MFA…)
  context/       app-wide state
  lib/           helpers (currency, filters, sessions, status labels)
  types/         shared TypeScript types
doc/             full project specification (PDF)
```

## Documentation

The full specification, covering scope, architecture, routes, data model, security and development phases, is in [`doc/Attractions_by_Vera_Project_Documentation.pdf`](doc/Attractions_by_Vera_Project_Documentation.pdf).
