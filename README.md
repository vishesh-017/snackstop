# Swiggy SnackStop

> **Your campus. Your cravings. Your food on wheels.**  
> Campus mobile food-van discovery, preordering, live pickup orchestration, Call the Van demand coordination, Super Admin governance, and statistical Demand Intelligence built for the **Swiggy Food for Thought 2.0** challenge.

---

## 1. Project Overview

**Swiggy SnackStop** connects college students, local campus food-van operators, and platform administrators in one shared web platform:

- **Student Portal:** Discover nearby vans, browse menus & categories, customise items, manage a multi-line cart, choose campus pickup zones/slots, confirm demo/pay-at-pickup orders, track real-time order progress with a pickup verification code, request vans to a campus location (*Call the Van*), and view recorded-order popularity recommendations.
- **Food Van Operator Portal:** Partner sign-in & registration, live KPI dashboard, incoming order accept/reject queue, preparation milestone controls, mandatory student pickup-code verification, menu item CRUD (with validated image uploads), van profile management, campus location & availability toggles, Call the Van dispatch (`Accepted` → `On the Way` → `Arrived`), preparation recommendations with operator feedback, and van-scoped intelligence.
- **Super Admin Portal:** Role-protected platform command centre (`/admin/login` & `/admin/dashboard`), student & operator suspension/approval workflows, food van onboarding & governance, central menu controls, paginated platform-wide order oversight with audited corrections, Call the Van tracking, campus location management, financial/operational analytics, append-only audit logs, platform maintenance settings, and **SnackStop Intelligence** (`/admin/demand-intelligence`).

---

## 2. Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, TypeScript, Vite 8 (Rolldown), Tailwind CSS v4, React Router v7, Lucide Icons |
| **State & Sync** | React Context (`SnackStopContext`), `localStorage` + `BroadcastChannel` cross-tab demo sync, optional `@supabase/supabase-js` Realtime |
| **Database & Auth Schema** | PostgreSQL / Supabase SQL migration (`supabase/migrations/202612180001_initial_snackstop_schema.sql`) with Row Level Security (RLS) policies and `transition_order_status` RPC |
| **Testing & Linting** | Vitest, React Testing Library (`@testing-library/react`, `@testing-library/jest-dom`), `jsdom`, `oxlint` |
| **Deployment** | Vercel static SPA (`vercel.json` client-side routing rewrite) + Supabase backend |

---

## 3. Application Architecture

SnackStop runs seamlessly in **two modes** driven by environment variables (`src/lib/supabase.ts`):

1. **Local Demo Mode (Default when `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are unset):**  
   All portals read/write to versioned `localStorage` keys and broadcast cross-tab updates immediately via `BroadcastChannel` (`swiggy_snackstop_sync_v5`) and `window` `storage` events.
2. **Supabase Production Mode:**  
   When configured with valid project credentials, `getSupabaseClient()` connects via the public `anon` key to the 17-table PostgreSQL schema, Supabase Auth, and Supabase Realtime channels (`subscribeToSnackStopRealtime`). Never configure `service_role` keys in client `.env` variables.

---

## 4. Project Folder Structure

```text
├── .env.example
├── vercel.json
├── vite.config.ts
├── vitest.config.ts
├── supabase/
│   ├── migrations/
│   │   └── 202612180001_initial_snackstop_schema.sql
│   └── seed/
│       └── demo_seed.sql
└── src/
    ├── lib/
    │   └── supabase.ts                  # Typed optional Supabase client & Realtime subscription helper
    ├── types/
    │   └── snackstop.ts                 # Shared domain types (User, Van, Product, Order, CallRequest, AuditLog)
    ├── data/
    │   └── snackstopData.ts             # Initial campus locations, sample vans, menus, and combos
    ├── context/
    │   ├── SnackStopContext.tsx          # Shared application state, auth, RBAC guards, cross-tab sync
    │   ├── snackStopContextDef.ts       # Context contract interface
    │   └── useSnackStop.ts              # Consumer hook
    ├── utils/
    │   ├── cartUtils.ts                 # Customisation pricing & order record builder
    │   ├── orderLifecycle.ts            # Order status state machine & pickup-code verification
    │   ├── callRequestLifecycle.ts      # Call the Van state machine & notifications
    │   ├── adminRBAC.ts                 # Role/account suspension assertions & analytics helpers
    │   ├── demandIntelligence.ts        # Statistical forecasting, peak hours, rule-based Q&A assistant
    │   ├── devSampleOrders.ts           # Isolated dev-only sample orders for Stage 6 chart testing
    │   ├── security.ts                  # Input sanitisation, upload validation, Web Crypto pickup codes, rate limits
    │   └── supabaseMigration.ts         # Controlled local-demo to Supabase JSON/SQL export helpers
    ├── components/
    │   ├── admin/                       # Overview, Students, Operators, Vans, Menu, Orders, Calls, Locations, Analytics, Intel, Settings, Audit Logs
    │   ├── common/                      # ErrorBoundary, SafeImage, VegBadge
    │   ├── home/                        # Hero, Nearby Vans, Recommendations, Favourites, CallVanModal, How It Works
    │   ├── intelligence/                # SVG Bar/Line/Donut/Heatmap charts & AnalyticsAssistantPanel
    │   ├── layout/                      # Header (role switcher, search, location), CartDrawer, Footer, NotificationBell
    │   ├── menu/                        # ProductDetailModal (customisations & pricing)
    │   ├── operator/                    # Operator Menu, Van Profile, Availability, Call Requests, Intelligence
    │   └── orders/                      # Status badges, progress tracker, Call the Van progress
    ├── pages/                           # Route-level pages (lazy-loaded via React.lazy + Suspense)
    └── test/                            # Vitest unit & React Testing Library end-to-end integration tests
```

---

## 5. Installation Instructions

```bash
npm install
```

---

## 6. Environment Variable Setup

Copy `.env.example` to `.env.local` (never commit `.env.local` or secrets):

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key-here
VITE_APP_ENV=development
VITE_ENABLE_DEMO_MODE=true
```

Leave `VITE_SUPABASE_URL` empty to run in **Local Demo Mode** immediately with zero external setup.

---

## 7. Database Configuration (Supabase PostgreSQL)

The schema in `supabase/migrations/202612180001_initial_snackstop_schema.sql` provisions **17 tables**:

- `profiles`, `students`, `operators`
- `pickup_locations`, `food_vans`, `menu_categories`, `menu_items`, `product_customisations`
- `orders`, `order_items`, `order_status_history`
- `call_requests`, `call_request_history`
- `notifications`, `reviews`, `admin_audit_logs`, `platform_settings`

Apply the schema and initial campus seed using the Supabase CLI or SQL Editor:

```bash
supabase db push
# Then execute supabase/seed/demo_seed.sql in SQL Editor
```

To migrate existing local demo vans/menus into Supabase without overwriting existing records, use `buildDemoExportBundle()` and `generateIdempotentMigrationSql()` in `src/utils/supabaseMigration.ts` (generates `INSERT ... ON CONFLICT DO NOTHING` SQL).

---

## 8. Authentication Setup & Role Configuration

Supported roles: **`student`**, **`operator`**, **`admin`**.

- **Students (`/login`, `/register`, `/profile`):** Can register a new campus student account, sign in with demo profiles, or browse immediately. Suspended students (`accountStatus === 'Suspended'`) are blocked from placing orders and Call the Van requests.
- **Food Van Operators (`/operator/login`, `/operator/register`):** Existing partners can sign in by van or new vans can apply via **Register Van Partner** (creates a `Pending Approval` operator + van record awaiting Admin approval).
- **Super Admin (`/admin/login`):** Protected command dashboard.

### Creating the Initial Super Admin Account Securely (Supabase)

1. Sign up the administrator email via Supabase Auth UI or `supabase.auth.signUp()` so no password is stored in frontend source code.
2. Promote that user in the **Supabase SQL Editor** using the privileged service connection:
   ```sql
   UPDATE public.profiles
   SET role = 'admin', account_status = 'Active'
   WHERE email = 'admin@yourdomain.edu';
   ```
3. Verify RLS policies allow `role = 'admin'` access while students and operators remain scoped to their own records.

### Operator Onboarding Workflow

1. Partner opens `/operator/register` and submits owner contact, van name, category, campus stop, and hours.
2. Platform creates a `Pending Approval` operator & van entry and raises an Admin notification.
3. Super Admin reviews and clicks **Approve** under **Food Vans** / **Operators** (`/admin/dashboard`).
4. Operator signs in at `/operator/login`, customises menu items, sets availability to **Open**, and begins fulfilling campus preorders.

---

## 9. Local Development Instructions

```bash
npm run dev
```

Open the URL printed by Vite (typically `http://localhost:5173`).

---

## 10. Testing Instructions

Run the automated Vitest + React Testing Library test suite, linter, and TypeScript production check:

```bash
npm test
npm run lint
npm run build
```

---

## 11. Production Build Instructions

```bash
npm run build
npm run preview
```

Route-level code splitting (`React.lazy` + `Suspense`) and Vite Rolldown `manualChunks` (`vendor`, `icons`, `supabase`) keep chunks lean for fast initial loads.

---

## 12. Deployment Instructions (Vercel + Supabase)

1. Create a Supabase project, run `supabase/migrations/202612180001_initial_snackstop_schema.sql` and `supabase/seed/demo_seed.sql`, and enable Supabase Realtime on `orders`, `call_requests`, `food_vans`, `menu_items`, and `notifications`.
2. In Vercel, import the repository (`vercel.json` is pre-configured for SPA rewrites and `npm run build` -> `dist`).
3. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_APP_ENV=production`, and `VITE_ENABLE_DEMO_MODE=false` in Vercel Environment Variables.
4. Add your Vercel deployment domain to Supabase Auth **Site URL** and **Redirect URLs**.
5. Deploy via Vercel (`vercel --prod` after authorisation).

---

## 13. Known Limitations

- **Demo Mode Fallback:** When Supabase environment variables are absent, persistence uses browser `localStorage` and `BroadcastChannel` (multi-tab sync on the same browser origin; single-device unless Supabase is connected).
- **Payments:** Checkout supports demo payment choices (`UPI (Demo)`, `Pay at Pickup`, `Cash at Pickup`) without collecting real payment credentials or processing live transactions.
- **Demand Intelligence:** Forecasting uses transparent statistical methods (historical daily averages, day-of-week averages, and exponential smoothing) rather than a trained remote ML model, and flags `Insufficient Data` when recorded history is sparse.
- **Call the Van Tracking:** `On the Way` and `Arrived` updates are operator-driven milestones; live GPS telemetry is intentionally not claimed or simulated.
