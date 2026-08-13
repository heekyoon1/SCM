# Procurement Planning MVP Prototype Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a locally runnable web prototype that demonstrates the complete procurement-planning flow from planning creation through demand, inventory, calculation, exception review, approval, and report preview.

**Architecture:** A Next.js App Router single-page prototype will use local demo state in the browser for the first phase. A pure calculation module will expose deterministic purchasing calculations, while view components show each PRD workflow step. The data boundary will be kept behind typed domain structures so SQLite/Supabase persistence can be added after user approval.

**Tech Stack:** Next.js, TypeScript, React, Tailwind CSS, Vitest, local demo state.

## Global Constraints

- MVP is a single-user local prototype; no authentication or external API integration.
- The app must be runnable at `http://localhost:3000`.
- The prototype must demonstrate the full flow using demo data before real sample files are provided.
- The first phase includes screens and representative calculations, not full production-grade import, persistence, or deployment.
- Do not implement Supplier shipping, customs, receiving, PO Match, payment, SFDC API, ERP API, FX-LIVE API, or Supabase persistence in this phase.

---

### Task 1: Create the local web application shell

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `next.config.mjs`
- Create: `app/layout.tsx`
- Create: `app/page.tsx`
- Create: `app/globals.css`

**Interfaces:**
- Produces the `/` route and shared styles used by all workflow views.

- [x] Create the Next.js package manifest with scripts `dev`, `build`, `start`, and `test`.
- [x] Create the root layout with Korean metadata and the global stylesheet.
- [x] Create the home route with a dashboard shell, left navigation, page title, and responsive content area.
- [x] Add a compact design system: dark navy navigation, blue section headers, yellow editable controls, blue calculated controls, exception badges, and table styles.
- [x] Verify the shell compiles with `npm run build`.

### Task 2: Add deterministic purchase calculation logic

**Files:**
- Create: `lib/domain/types.ts`
- Create: `lib/domain/calculate-plan.ts`
- Create: `tests/calculate-plan.test.ts`

**Interfaces:**
- `calculatePlan(input: CalculationInput): CalculationOutput` returns calculation rows, totals, and exceptions.
- Input includes demand, inventory, open PO, item rules, BOM lines, and policy values.

- [x] Write a failing test for device net requirement, inventory/Open PO subtraction, MOQ rounding, and totals.
- [x] Run `npm test -- --run tests/calculate-plan.test.ts` and confirm it fails because the calculation module does not exist.
- [x] Write a second failing test for option attachment-rate demand and Flex exception detection.
- [x] Implement typed domain objects and the smallest pure calculation function that satisfies both tests.
- [x] Run the focused tests and then the full test command.

### Task 3: Build the end-to-end workflow UI with demo data

**Files:**
- Create: `lib/demo-data.ts`
- Create: `components/procurement-app.tsx`
- Modify: `app/page.tsx`

**Interfaces:**
- `demoPlan` provides one planning cycle with OL, SFDC, Bulk-deal, meeting adjustment, stock, Open PO, BOM, supplier rules, and policies.
- `ProcurementApp` owns the prototype step state and renders the workflow views.

- [x] Add demo data matching the PRD: two devices, shared options, one Flex exception, one Open PO, and MOQ/Lead Time values.
- [x] Add workflow navigation for Dashboard, Plan Setup, Demand, Inventory, Masters, Calculation, Exceptions/Approval, and Report.
- [x] Add Plan Setup view with month, target month, currency, and calculation version.
- [x] Add Demand view with source tabs, validation summary, meeting adjustment, and “수요 확정” action.
- [x] Add Inventory view with ending inventory and Open PO tables plus completion state.
- [x] Add Masters view with compact item/BOM/supplier/policy cards.
- [x] Add Calculation view with summary cards, calculation table, formula explanation, and “계산 실행” action.
- [x] Add Exceptions/Approval view with exception filters, adjustment control, reason input, and approve/reject actions.
- [x] Add Report view with executive summary, comparison cards, report metadata, and download button placeholder.
- [x] Keep the flow state local and make major actions update status indicators without requiring a backend.

### Task 4: Verify the local web flow visually and technically

**Files:**
- Modify: `components/procurement-app.tsx` or `app/globals.css` only if verification finds defects.

**Interfaces:**
- The `/` route must render without runtime errors and all eight workflow views must be navigable.

- [x] Run `npm test` and record the result: 1 test file, 2 tests passed.
- [x] Run `npm run build` and record the result: production build and TypeScript checks passed.
- [x] Start the dev server and open `http://localhost:3000` in the in-app browser.
- [x] Check the dashboard, demand, calculation, exceptions, and report screens for clipped content or broken interactions.
- [x] Fix only defects found during verification.
- [x] Stop after the first-phase prototype is viewable and request user approval before adding persistence or further production features.
