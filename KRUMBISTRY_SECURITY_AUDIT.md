# KRUMBISTRY.COM — Production Security Audit & Remediation Report

**Target Application:** KRUMBISTRY Bake Shop (`https://krumbistry.com`)  
**Stack:** Next.js 16.4.5 (App Router), React 19.3, TypeScript 5, Prisma ORM 6.19.3, Neon PostgreSQL, Cloudinary, Vercel  
**Audit Date:** December 3, 2026  

---

## 1. Overall Security Assessment

Prior to remediation, the application had **4 CRITICAL**, **4 HIGH**, and **3 MEDIUM** security vulnerabilities across POS API authorization, offline credential exposure, cryptographic middleware verification, missing HTTP security headers (flagged by Mozilla Observatory), rate limiting, and upload validation.

All critical and high-severity code-level vulnerabilities have been remediated and verified locally against a production Next.js build (`npm run build` + `next start`). Live production (`https://krumbistry.com`) will reflect these security headers and API protections as soon as this codebase is deployed to Vercel.

---

## 2. Project Discovery & Security Architecture Map

| File / Subsystem | Security Responsibility |
|---|---|
| `next.config.ts` | Global HTTP security headers, CSP, HSTS, `poweredByHeader: false`, `no-store` caching on `/api/admin/*` and `/api/pos/*` |
| `src/middleware.ts` | Edge runtime cryptographic HMAC-SHA256 verification and expiration check for `/pos/*` and `/admin/*` cookies |
| `src/lib/auth.ts` | Admin HMAC-SHA256 session signing/verification (`krumbistry_admin_session`), bcrypt password hashing (cost 12) |
| `src/lib/posAuth.ts` | POS HMAC-SHA256 session signing/verification (`krumbistry_pos_session`), live staff active & device revocation checks, RBAC permissions |
| `src/lib/adminSecurity.ts` | Admin 3-attempt account lockout (5 min) and 6-digit password reset OTP verification |
| `src/lib/rateLimit.ts` | Sliding-window IP/device rate limiter for authentication, password reset, and public upload endpoints |
| `src/lib/cloudinary.ts` | Server-side Cloudinary upload and deletion using server-only environment variables |
| `src/lib/posDb.ts` & `src/lib/posSyncEngine.ts` | Offline POS IndexedDB storage (Dexie), offline queue, and server synchronization |
| `src/app/api/admin/**` | Protected Admin REST endpoints (all verified via `getAdminSession()`) |
| `src/app/api/pos/**` | Protected POS REST endpoints (all verified via `requirePosSession()`) |
| `src/app/api/upload/route.ts` | Public custom-order reference photo upload (rate-limited, MIME + size validated) |

---

## 3. Mozilla Observatory Findings & Security Headers Implemented

### Live Baseline (`curl.exe -I https://www.krumbistry.com/` before deploy)
- Present: `Strict-Transport-Security: max-age=63072000` (provided by Vercel).
- Missing: `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`.

### Headers Implemented in `next.config.ts`
| Header | Configured Value | Rationale |
|---|---|---|
| `Content-Security-Policy` | `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: blob: https://res.cloudinary.com; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https://res.cloudinary.com; frame-src 'none'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests` | Blocks unauthorized scripts, clickjacking, object embeds, and third-party exfiltration. No `'unsafe-eval'` in production. `'unsafe-inline'` is retained for Next.js static prerendered hydration scripts (`__next_f`) so static pages (`/`, `/menu`, `/checkout`, `/pos`) render without breakage. |
| `X-Content-Type-Options` | `nosniff` | Prevents MIME-type sniffing attacks. |
| `X-Frame-Options` | `DENY` | Legacy clickjacking protection alongside CSP `frame-ancestors 'none'`. |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Prevents leaking sensitive URL paths/query parameters to third parties. |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=(), usb=()` | Disables unused hardware/browser APIs. |
| `Cross-Origin-Opener-Policy` | `same-origin` | Isolates browsing context against Spectre/cross-origin window attacks. |
| `Strict-Transport-Security` | `max-age=63072000` (production) | Matches Vercel's 2-year HSTS policy without prematurely forcing `includeSubDomains`/`preload`. |
| `X-Powered-By` | Removed (`poweredByHeader: false`) | Reduces framework fingerprinting. |
| `Cache-Control` (`/api/admin/*`, `/api/pos/*`) | `no-store, max-age=0` | Prevents sensitive API responses from being cached in shared proxies or browsers. |

**Intentionally Unset Headers:**
- `Cross-Origin-Embedder-Policy` (`require-corp`) and `Cross-Origin-Resource-Policy: same-origin` are intentionally left unset because external Cloudinary images (`res.cloudinary.com`) and Google Fonts (`fonts.gstatic.com`) are loaded cross-origin and would be blocked if `COEP: require-corp` were enforced without CORP headers on those CDNs.

---

## 4. Detailed Vulnerability Findings & Remediation

### [CRITICAL-01] Unauthenticated Exposure of Staff PIN Hashes (`/api/pos/auth/offline-pack`)
- **Affected File:** `src/app/api/pos/auth/offline-pack/route.ts`
- **Description:** Endpoint had no authentication check, returned bcrypt `pinHash` values for all active staff members, and auto-provisioned arbitrary `deviceCode` values as `AUTHORIZED`.
- **Risk:** Complete compromise of all POS staff and owner accounts via offline brute-force cracking of 4–6 digit PIN hashes.
- **Evidence:** Direct inspection showed `GET` queried `db.staff.findMany({ select: { pinHash: true } })` without calling `requirePosSession()`.
- **Fix Implemented:** Enforced `requirePosSession()` (or `getAdminSession()`), removed unauthenticated device auto-provisioning, and verified `device.allowOffline` and `device.status !== "REVOKED"`.
- **Verification Result:** **PASSED** — Unauthenticated `GET /api/pos/auth/offline-pack` returns `HTTP 401`.

### [CRITICAL-02] Unauthenticated POS Transaction & Inventory Sync (`/api/pos/sync`)
- **Affected File:** `src/app/api/pos/sync/route.ts`
- **Description:** `POST /api/pos/sync` did not require a POS session and fell back to matching any `AUTHORIZED` device in the database.
- **Risk:** Any unauthenticated external user could inject fraudulent sales, alter product inventory counts, and record fake `CASH_IN`/`CASH_OUT` drawer movements.
- **Evidence:** `POST` handler parsed JSON and queried `db.device` without calling `requirePosSession()`.
- **Fix Implemented:** Enforced `requirePosSession()`, removed the wildcard `{ status: "AUTHORIZED" }` device fallback, and returned proper `401`/`403` error codes.
- **Verification Result:** **PASSED** — Unauthenticated `POST /api/pos/sync` returns `HTTP 401`.

### [CRITICAL-03] Swallowed Authentication Errors on POS APIs
- **Affected Files:** `src/app/api/pos/dashboard/route.ts`, `src/app/api/pos/register/route.ts`, `src/app/api/pos/sales/route.ts`
- **Description:** `requirePosSession()` calls were wrapped in empty `try { ... } catch {}` blocks, allowing unauthenticated access to daily sales totals, receipt history, drawer balances, and opening new register shifts (`POST /api/pos/register`).
- **Risk:** Unauthorized disclosure of financial revenue/customer orders and unauthorized cash register manipulation.
- **Fix Implemented:** Removed swallowed catch blocks; all endpoints now strictly enforce `requirePosSession()` and bind opened shifts to `session.staffId`.
- **Verification Result:** **PASSED** — Unauthenticated requests to `/api/pos/dashboard`, `/api/pos/sales`, and `/api/pos/register` all return `HTTP 401`.

### [CRITICAL-04] Hardcoded Fallback Secrets & Default Admin Bootstrap Password
- **Affected Files:** `src/lib/auth.ts`, `src/lib/posAuth.ts`, `src/app/api/admin/login/route.ts`
- **Description:** Session signing fell back to hardcoded strings if `AUTH_SECRET` was missing, and `POST /api/admin/login` contained a hardcoded fallback password (`Krumbistry@2026!`).
- **Risk:** Session cookie forgery if `AUTH_SECRET` is misconfigured; unauthorized super-admin login via known hardcoded credentials.
- **Fix Implemented:** Production now throws if `AUTH_SECRET` (< 16 chars) is missing; hardcoded admin password was removed and bootstrap login is strictly gated to explicit `ADMIN_EMAIL` + `ADMIN_INITIAL_PASSWORD` environment variables AND `db.admin.count() === 0`.
- **Verification Result:** **PASSED** — Verified via code review and production build.

### [HIGH-01] Middleware Only Checked Cookie Presence (Bypassable with Forged Cookie)
- **Affected File:** `src/middleware.ts`
- **Description:** Middleware only checked `if (!posSession?.value)` without verifying the HMAC signature or expiration timestamp.
- **Risk:** Setting any dummy cookie bypassed middleware route protection for `/pos/*` and `/admin/*`.
- **Fix Implemented:** Implemented Edge-compatible Web Crypto (`crypto.subtle`) HMAC-SHA256 signature verification, constant-time comparison, and `expiresAt` validation. Invalid or expired cookies are cleared and redirected to login.
- **Verification Result:** **PASSED** — Forged cookies on `GET /pos` and `GET /admin` return `HTTP 307` redirect to login.

### [HIGH-02] Missing Server-Side Rate Limiting on POS PIN Login & Admin Password Reset
- **Affected Files:** `src/app/api/pos/auth/login/route.ts`, `src/app/api/admin/forgot-password/route.ts`, `src/app/api/admin/reset-password/route.ts`, `src/lib/rateLimit.ts`
- **Description:** Online POS PIN login had no server-side rate limiting; admin password reset endpoints had no IP throttling.
- **Risk:** Online brute-force attacks against 4-digit/6-digit staff PINs and 6-digit password reset codes.
- **Fix Implemented:** Added sliding-window rate limiting (`src/lib/rateLimit.ts`): POS PIN login limited to 5 attempts per 5 minutes per IP+device (reset on success); forgot/reset password limited to 5 attempts per 15 minutes per IP, returning `HTTP 429` with `Retry-After`.
- **Verification Result:** **PASSED** — Verified via code review and production build.

### [HIGH-03] Upload Endpoint JSON Bypass & Unrestricted Cloudinary Folder
- **Affected Files:** `src/app/api/upload/route.ts`, `src/app/api/admin/upload/route.ts`
- **Description:** Sending `Content-Type: application/json` bypassed both `MAX_FILE_SIZE` and `ALLOWED_MIME_TYPES` validation, allowing arbitrary URLs (Cloudinary SSRF) or oversized payloads; `/api/admin/upload` accepted arbitrary `folder` strings.
- **Risk:** Storage abuse, SSRF via Cloudinary remote fetch, and overwriting files in arbitrary folders.
- **Fix Implemented:** Enforced strict base64 image data URI regex (`^data:image/(jpeg|jpg|png|webp|heic|gif);base64,...`) and decoded byte-size checks on JSON payloads, restricted admin upload folders to an explicit allowlist, and added IP rate limiting (15 uploads / 10 min) on public `POST /api/upload`.
- **Verification Result:** **PASSED** — `POST /api/upload` with an external URL JSON payload returns `HTTP 400`.

### [HIGH-04] Missing HTTP Security Headers (Mozilla Observatory)
- **Affected File:** `next.config.ts`
- **Description:** Production responses lacked CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and `Cross-Origin-Opener-Policy`.
- **Fix Implemented:** Added full security header suite in `next.config.ts`.
- **Verification Result:** **PASSED** — Confirmed all 7 headers present and `X-Powered-By` absent on local production server (`next start`).

### [MEDIUM-01] Live Revocation Not Checked in `requirePosSession()`
- **Affected File:** `src/lib/posAuth.ts`
- **Description:** `requirePosSession()` only validated cookie HMAC/expiry without checking if staff was deactivated or device was revoked in PostgreSQL.
- **Fix Implemented:** `requirePosSession()` now checks live `staff.active`, `staff.role`, and `device.status !== "REVOKED"` on every protected API call.
- **Verification Result:** **PASSED** — Verified via build and auth tests.

### [MEDIUM-02] Internal Security Records Loaded in `getSettings()` & `secretTokenHash` Selected in `/api/admin/staff`
- **Affected Files:** `src/services/settingsService.ts`, `src/app/api/admin/staff/route.ts`
- **Description:** `getSettings()` loaded `auth_sec_*` keys from `SiteSetting`; `GET /api/admin/staff` returned full `Device` rows including `secretTokenHash`.
- **Fix Implemented:** Filtered out `NOT: { key: { startsWith: "auth_sec_" } }` in `settingsService.ts` and added an explicit `select` excluding `secretTokenHash` in `GET /api/admin/staff`.
- **Verification Result:** **PASSED** — Verified via code review and build.

### [MEDIUM-03] `POST /api/pos/checkout` Returned HTTP 500 Instead of 401 When Unauthenticated
- **Affected File:** `src/app/api/pos/checkout/route.ts`
- **Description:** Catch block mapped `UNAUTHORIZED` and `FORBIDDEN` errors from `requirePosSession()` to `HTTP 500`.
- **Fix Implemented:** Explicitly mapped `UNAUTHORIZED` → `401` and `FORBIDDEN` → `403`.
- **Verification Result:** **PASSED** — Verified via build.

---

## 5. Cookie & Session Security ("No cookies detected" in Observatory)

Mozilla Observatory reported **"No cookies detected"** on `https://krumbistry.com` because **public storefront pages (`/`, `/menu`, `/about`, `/contact`, `/checkout`) genuinely do not set cookies** — which is privacy-friendly and secure.

Authentication cookies are issued only on authenticated routes:
- `krumbistry_admin_session`: `HttpOnly`, `Secure` (production), `SameSite=Lax`, `Path=/`, `Max-Age=7d`, HMAC-SHA256 signed.
- `krumbistry_pos_session`: `HttpOnly`, `Secure` (production), `SameSite=Lax`, `Path=/`, `Max-Age=12h`, HMAC-SHA256 signed.
- `localStorage` (`krumbistry_pos_active_staff`) is used solely for non-sensitive UI display caching (name/role) and **never** trusted for server authorization.

---

## 6. Dependency Audit (`npm audit --omit=dev`)

`npm audit --omit=dev` reported **4 high-severity advisories** solely inside build/CLI transitive dependencies of `prisma@6.19.3`:
- `deepmerge-ts <8.0.0` (stack exhaustion in `@prisma/config`)
- `effect <=3.22.0` (ReDoS in `@prisma/config`)

**Assessment:** These packages belong to the Prisma CLI/config toolchain (`@prisma/config`), not the runtime HTTP request path of the Next.js server. Upgrading automatically requires a breaking major jump to `prisma@7.10.1`. Per security best practices, `npm audit fix --force` was **not** run; plan a scheduled Prisma v7 migration in a staging branch.

---

## 7. Security Verification Results (Local Production Build)

| Test Case | Expected | Observed | Status |
|---|---|---|---|
| `HEAD /` security headers | All 7 headers present, no `X-Powered-By` | All 7 present, `X-Powered-By` empty | **PASS** |
| `GET /pos` without login | Redirect to `/pos/login` | `HTTP 307` | **PASS** |
| `GET /admin` without login | Redirect to `/admin/login` | `HTTP 307` | **PASS** |
| `GET /pos` with forged cookie | Reject & redirect | `HTTP 307` | **PASS** |
| `GET /admin` with forged cookie | Reject & redirect | `HTTP 307` | **PASS** |
| `GET /api/admin/orders` (no auth) | `HTTP 401` | `HTTP 401` | **PASS** |
| `PATCH /api/admin/products/test` (no auth) | `HTTP 401` | `HTTP 401` | **PASS** |
| `GET /api/pos/dashboard` (no auth) | `HTTP 401` | `HTTP 401` | **PASS** |
| `GET /api/pos/sales` (no auth) | `HTTP 401` | `HTTP 401` | **PASS** |
| `GET /api/pos/register` (no auth) | `HTTP 401` | `HTTP 401` | **PASS** |
| `GET /api/pos/auth/offline-pack` (no auth) | `HTTP 401` | `HTTP 401` | **PASS** |
| `POST /api/pos/sync` (no auth) | `HTTP 401` | `HTTP 401` | **PASS** |
| `POST /api/orders` (invalid payload) | `HTTP 400` | `HTTP 400` | **PASS** |
| `POST /api/upload` (external URL JSON) | `HTTP 400` | `HTTP 400` | **PASS** |
| `npm run build` (TypeScript + 81 routes) | Exit code 0 | Exit code 0 | **PASS** |

---

## 8. Files Modified / Created

1. `next.config.ts` — Security headers, CSP, HSTS, `poweredByHeader: false`, API `no-store` caching.
2. `src/middleware.ts` — Edge Web Crypto HMAC-SHA256 signature & expiration verification.
3. `src/lib/rateLimit.ts` — New sliding-window rate limiter utility.
4. `src/lib/auth.ts` — Production enforcement of `AUTH_SECRET`.
5. `src/lib/posAuth.ts` — Production enforcement of `AUTH_SECRET` + live staff active & device revocation checks.
6. `src/app/api/admin/login/route.ts` — Removed hardcoded bootstrap password.
7. `src/app/api/admin/forgot-password/route.ts` — Added IP rate limiting.
8. `src/app/api/admin/reset-password/route.ts` — Added IP rate limiting.
9. `src/app/api/admin/staff/route.ts` — Excluded `secretTokenHash` from device query.
10. `src/app/api/admin/upload/route.ts` — Strict base64 image & size validation + folder allowlist.
11. `src/app/api/upload/route.ts` — IP rate limiting + strict base64 image & size validation.
12. `src/app/api/pos/auth/login/route.ts` — Server-side PIN brute-force rate limiting (5 attempts / 5 min).
13. `src/app/api/pos/auth/offline-pack/route.ts` — Enforced authentication, removed public PIN hash exposure & auto-provisioning.
14. `src/app/api/pos/dashboard/route.ts` — Enforced `requirePosSession()`.
15. `src/app/api/pos/register/route.ts` — Enforced `requirePosSession()` on GET and POST.
16. `src/app/api/pos/sales/route.ts` — Enforced `requirePosSession()` and proper status codes.
17. `src/app/api/pos/sync/route.ts` — Enforced `requirePosSession()`, removed wildcard device fallback.
18. `src/app/api/pos/checkout/route.ts` — Mapped `UNAUTHORIZED`/`FORBIDDEN` to `401`/`403`.
19. `src/services/settingsService.ts` — Filtered out internal `auth_sec_*` keys.

---

## 9. Remaining Risks & Production Launch Recommendations

1. **Vercel Environment Variables (Manual Check Required):**
   - Ensure `AUTH_SECRET` is set in Vercel Project Settings (Production & Preview) to a strong random 32+ character string (`openssl rand -base64 32`). Because hardcoded fallbacks are now disabled in production, login will refuse to sign tokens if `AUTH_SECRET` is missing.
   - Ensure `DATABASE_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` are set as server-only variables (never prefixed with `NEXT_PUBLIC_`).
2. **Distributed Rate Limiting:**
   - The implemented `src/lib/rateLimit.ts` uses in-memory per-instance state. On Vercel Serverless (multiple concurrent lambdas), consider upgrading to **Upstash Redis** (`@upstash/ratelimit`) for globally consistent rate limiting across cold starts.
3. **Offline POS Tradeoff:**
   - Offline PIN verification relies on bcrypt hashes cached in the terminal's IndexedDB (`posDb.offlineStaff`) *after* an authenticated online login. Restrict physical access to POS tablets/terminals and revoke lost devices promptly in `/admin/staff`.
4. **Neon PostgreSQL Backups:**
   - Enable Point-in-Time Recovery (PITR) and automated daily snapshots in the Neon Console.
5. **Re-Scan After Deployment:**
   - Deploy these changes to Vercel, then verify live headers with `curl.exe -I https://www.krumbistry.com/` and re-run the Mozilla Observatory scan.
