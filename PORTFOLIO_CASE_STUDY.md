# KRUMBISTRY Bake Shop — Full-Stack Luxury E-Commerce, Admin Portal & Offline-First POS System

**Live Website:** [krumbistry.com](https://krumbistry.com)  
**Built By:** NexGenByte ([nexgenbyte.com](https://nexgenbyte.com))  
**Category:** Full-Stack Web Application · E-Commerce · Point of Sale (POS) · Enterprise Admin Dashboard

---

## Project Overview

**KRUMBISTRY Bake Shop** is a full-stack luxury artisanal bakery platform engineered for both online customer ordering and multi-device in-store retail operations. Built on **Next.js (App Router)**, **TypeScript**, **Prisma ORM**, and **Neon PostgreSQL**, the platform unifies three distinct systems into a single cohesive architecture:

1. **Customer-Facing Luxury Storefront (`/`, `/menu`, `/checkout`, `/custom-orders`)** — A responsive storefront featuring curated collections, dynamic product variants with per-option pricing, a persistent shopping bag, structured delivery checkout, and custom celebration cake inquiries with reference photo uploads.
2. **Offline-First Multi-Device POS Terminal (`/pos`)** — A PWA-ready retail Point of Sale system supporting multiple branch terminals, PIN-based staff login (4-digit & 6-digit), variant selection, percentage/fixed discounts, cash drawer shift management, 80mm thermal receipt printing, and automatic IndexedDB offline queuing & server synchronization.
3. **Protected Admin & Operations Portal (`/admin`)** — A comprehensive management dashboard for products, priced variations, categories, inventory & stock movements, online orders, custom cake inquiries, customer reviews, staff & terminal device authorization, and live Cloudinary + Neon PostgreSQL storage monitoring.

---

## Tech Stack

| Layer                     | Technologies                                                                                   |
| ------------------------- | ---------------------------------------------------------------------------------------------- |
| **Frontend**              | Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS 4, GSAP, Lucide Icons            |
| **Backend & API**         | Next.js Route Handlers, Zod Schema Validation, Edge Middleware (Web Crypto HMAC-SHA256)        |
| **Database & ORM**        | Neon Serverless PostgreSQL, Prisma ORM 6 (`@prisma/adapter-neon`)                              |
| **Offline Storage**       | Dexie.js (IndexedDB) + PWA Service Worker (`/pos-sw.js`)                                       |
| **Media Storage**         | Cloudinary (`cloudinary` SDK) with server-side upload validation & CDN delivery                |
| **Email & Notifications** | Nodemailer (order confirmations & admin password-reset OTPs) + WhatsApp Concierge deep links   |
| **Security**              | HMAC-SHA256 HttpOnly cookies, `bcryptjs`, sliding-window rate limiting, CSP & security headers |
| **Deployment**            | Vercel                                                                                         |

---

## Key Features Implemented

### 1. Customer Storefront & Ordering Experience

- **Dynamic Homepage & Menu (`/`, `/menu`, `/menu/[slug]`)**: Real-time category and product showcase with search, category filtering, sorting, and `force-dynamic` rendering so new bakery items appear immediately.
- **Priced Product Variations**: Customers can choose options (e.g., cake weights `1 lb`, `2 lbs`, `3 lbs` or box sizes `6 pcs`, `12 pcs`) with dynamic pricing, weight/servings info, and server-side price verification during checkout.
- **Shopping Bag & Dedicated Checkout (`/checkout`)**: Slide-out cart drawer with live free-delivery progress bar, followed by a 3-step checkout flow capturing contact details, structured street/area/landmark delivery info, preferred delivery timing, gift notes, Cash on Delivery confirmation, and WhatsApp order tracking.
- **Custom Celebration Orders (`/custom-orders`)**: Dedicated custom cake request flow with event details, flavor/filling options, and validated reference image uploads to Cloudinary.
- **Customer Reviews**: Moderated product review system with star ratings and admin approval workflow.

### 2. Multi-Device Offline-First POS Terminal (`/pos`)

- **Fast Counter Checkout (`/pos`)**: Touch-friendly catalog grid with category tabs, instant search, live stock badges, variant picker modal, percentage (`5%`, `10%`, `15%`, `20%`, or custom `%`) and fixed PKR discounts, and multi-method payment support (Cash with change calculation, Card, JazzCash, Easypaisa, Bank Transfer).
- **80mm Thermal Receipt Printing**: Isolated offscreen iframe printing formatted for standard 80mm thermal rolls (`Arial` typography, zero layout disruption to the POS screen, single-page output, and reprint support from `/pos/sales`).
- **Offline Continuity & Sync Engine (`/pos/sync`)**:
  - Product catalog, categories, and authorized staff credentials are cached locally in **IndexedDB (Dexie)**.
  - Sales recorded while offline are queued locally with idempotent `clientTransactionId` keys and automatically synchronized to Neon PostgreSQL when connectivity returns, complete with oversell conflict detection (`InventoryConflict`).
- **Register Shift Management (`/pos/register` & `/pos/dashboard`)**: Opening cash float tracking, `CASH_IN` / `CASH_OUT` drawer movements, expected cash calculation, and end-of-shift reconciliation synced across `/pos/register` and `/pos/dashboard`.
- **PIN Authentication & RBAC (`/pos/login`)**: Supports 4-digit and 6-digit staff PINs (`OWNER`, `MANAGER`, `CASHIER`), terminal device code binding, and role-based permissions (e.g., restricting discounts and device management).

### 3. Admin Portal (`/admin`)

- **Operations Dashboard (`/admin`)**: Real-time revenue, order counts, custom cake requests, inquiries, and recent online orders.
- **Catalog & Priced Variations (`/admin/products`, `/admin/categories`)**: Full CRUD for products, gallery images, inventory tracking (`stockQuantity`, `lowStockThreshold`), and a visual variation builder with quick presets (`1 lb / 2 lbs / 3 lbs`, `Box of 6 / 12`).
- **Order & Fulfillment Separation (`/admin/orders`)**: Dedicated online order management (cleanly separated from POS counter sales in `/pos/sales`), status updates, and payment tracking.
- **Staff & Terminal Control (`/admin/staff`)**: Create/delete staff, assign 4/6-digit PINs, and authorize or revoke POS terminals.
- **System Storage Monitoring (`/admin/settings`)**: Live **Storage & Usage** dashboard querying the Cloudinary Admin API and PostgreSQL (`pg_database_size(current_database())`) with progress indicators, error isolation, and refresh caching.

---

## Security Architecture Highlights

- **Edge Cryptographic Middleware (`src/middleware.ts`)**: Verifies HMAC-SHA256 signatures and token expiration via Web Crypto (`crypto.subtle`) on all `/pos/*` and `/admin/*` routes.
- **Server-Side Auth & Live Revocation**: Every Admin and POS API route independently verifies `HttpOnly`, `Secure`, `SameSite=Lax` signed session cookies, plus live database checks for staff active status and terminal revocation.
- **Brute-Force & Abuse Protection**: Sliding-window rate limiting on POS PIN login, admin password reset, and public image uploads, plus 3-attempt admin account lockouts.
- **HTTP Security Headers (`next.config.ts`)**: Enforces `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, `Strict-Transport-Security`, and `no-store` caching on private APIs.

---

## Portfolio Summary (Short Version for NexGenByte.com)

> **KRUMBISTRY Bake Shop** is a luxury e-commerce storefront, multi-device offline-first POS terminal, and enterprise admin portal built by NexGenByte using Next.js, TypeScript, Prisma, Neon PostgreSQL, Cloudinary, and Vercel. The platform connects online customer ordering—complete with priced product variations, custom cake inquiries, and structured checkout—with an in-store POS capable of offline IndexedDB sales queuing, 80mm thermal receipt printing, shift cash management, and role-based PIN authentication, all secured by Edge HMAC session verification and hardened security headers.
