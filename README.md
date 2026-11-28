# Trip Splitter

Trip Splitter is a two-page React and TypeScript application for five friends returning from a Goa trip to record shared expenses, split costs fairly, and track who owes whom.

## Install & Run

```bash
npm install
npm run dev
```

Other scripts:
- `npm run build` — Type-check and build production bundle
- `npm run typecheck` — Run strict TypeScript compiler checks
- `npm run lint` — Run ESLint with `typescript-eslint`
- `npm run test` — Run Vitest and React Testing Library tests

## Implemented Features

- **Expenses Page (`/`)**: Displays all five member balances (`Gets back ₹X`, `Owes ₹X`, `Settled up`), expenses sorted newest-first, category filtering (`All`, `Food`, `Travel`, `Stay`, `Activities`, `Other`) with live visible total, delete confirmation modal, empty states, and a temporary success banner after adding an expense.
- **Add Expense Page (`/expenses/new`)**: Form with plain TypeScript validation for description (≤60 chars), amount (>₹0 to ₹10,00,000, max 2 decimals), payer, non-future date, category, and three split modes:
  - **Equal split**: Select any subset of members (payer optional).
  - **Exact amounts**: Per-member rupee inputs with live remaining/excess indicator.
  - **Percentages**: Per-member percentage inputs (0–100%, max 2 decimals, totaling 100%).
- **Persistence**: Uses `localStorage` (`src/services/storage.ts`) so additions and deletions survive browser reloads without a backend, initializing from official sample data (`src/data/sample-data.json`) when empty or corrupted.

## Engineering Decisions

1. **Integer Paise for All Money**: Floating-point rupee math introduces rounding drift (`0.1 + 0.2 !== 0.3`). Every amount is parsed via string splitting into integer paise (`₹1,250.50` → `125050`) and formatted for display with `Intl.NumberFormat('en-IN')`.
2. **Deterministic Remainder Allocation**: Equal splits distribute remainder paise one at a time in ascending member ID order (`calculateEqualSplit`). Percentage splits use basis points (`100% = 10000`) and largest-remainder allocation with ascending member ID tie-breaking (`calculatePercentSplit`), ensuring member balances always sum to `₹0`.
3. **Redux vs. Component State**: Shared domain state (`members` and `expenses`) lives in Redux Toolkit (`src/features/expenses/expensesSlice.ts`) and syncs to `localStorage`. Ephemeral UI state (category filter, delete confirmation target, and form inputs) stays in local React state to avoid unnecessary global churn.

## Unfinished Functionality & Next Steps

No core requirements are unfinished. With another day, I would add:
- A minimal-transfer "Settle Up" suggestion list showing exact payments between debtors and creditors.
- Editing existing expenses and keyboard focus trapping inside the confirmation dialog.

## AI Tool Usage

AI coding assistance was used to scaffold the initial Vite configuration, draft boilerplate CSS Modules, and generate test scaffolding. All financial algorithms, validation rules, and edge-case assertions were reviewed and verified against deterministic test cases.
