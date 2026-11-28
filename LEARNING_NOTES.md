# Learning Notes & Interview Study Guide — Trip Splitter

## 1. Architecture & Data Flow
- **Pure Domain Layer (`src/utils/`)**: `money.ts`, `split.ts`, `balance.ts`, `validation.ts` have zero React or Redux imports. Every calculation is deterministic and unit-tested directly.
- **State & Persistence (`src/features/expenses/expensesSlice.ts`, `src/services/storage.ts`)**: Redux holds `members` and `expenses`. `loadExpenses()` runs at store initialization and falls back to `sample-data.json` if `localStorage` is missing, malformed JSON, or fails `isValidStorageData()`. `addExpense` and `deleteExpense` reducers call `saveExpenses()`.
- **UI Layer (`src/pages/`, `src/components/`)**: Functional components + CSS Modules. `ExpensesPage` computes balances from unfiltered `expenses` using `useMemo`, sorts visible expenses newest-first, and handles category filtering and delete confirmation. `AddExpenseForm` manages local form state and runs `validateExpenseForm()` on submit.

---

## 2. 5-Minute Project Walkthrough (For Interviews)
1. **Problem & Stack (30s)**: Trip Splitter tracks shared Goa trip expenses for 5 friends using React 19, TypeScript (`strict: true`), Redux Toolkit, React Router, and `localStorage` persistence, with zero form/UI libraries.
2. **Data Model & Money Engine (90s)**: All money is stored as integer paise (`₹1,250.50` = `125050`) parsed from strings without floats. `Split` is a discriminated union (`equal | exact | percent`). Equal splits distribute remainder paise in ascending member ID order; percentage splits use integer basis points (`100% = 10000`) and largest-remainder allocation with ascending ID tie-breaking.
3. **Balances & Invariant (45s)**: `calculateMemberBalances` computes `paid - owed` across all 5 members using unfiltered expenses. Because every split function allocates 100% of `expense.amount`, the sum of all 5 balances is always `0`.
4. **State, Routing & Persistence (45s)**: `expensesSlice` initializes from `storage.ts` (with runtime validation + sample-data fallback) and persists on add/delete. Ephemeral UI state (filter, modal, form inputs) stays in local `useState`.
5. **Validation, Accessibility & Tests (60s)**: Plain TypeScript validators check every field on Save and attach `aria-invalid`/`role="alert"` errors. Vitest + RTL cover unit math, storage fallbacks, slice persistence, and full user flows.

---

## 3. 25+ Technical Interview Questions & Answers

### React & Routing
1. **Why keep form inputs in `useState` instead of Redux?** — Keystrokes are local UI state; putting them in Redux adds boilerplate and triggers store subscribers on every character.
2. **Why wrap `calculateMemberBalances` in `useMemo` on `ExpensesPage`?** — It avoids recomputing all shares when unrelated local state (like `selectedCategory` or `deleteTarget`) changes.
3. **How does `NavLink` show the active page?** — React Router passes `{ isActive }` to `className={({ isActive }) => ...}` in `Navbar.tsx`, applying `.active`.
4. **How is the temporary success message passed after saving?** — `AddExpenseForm` calls `navigate('/', { state: { successMessage } })`; `ExpensesPage` reads `location.state`, stores it in local state, clears router history state with `navigate(location.pathname, { replace: true, state: null })`, and auto-dismisses after 5s.
5. **How does `ConfirmDialog` handle keyboard Escape?** — A `useEffect` registers a `window` `keydown` listener when `isOpen` is true and cleans it up on unmount/close.

### TypeScript
6. **Why use a discriminated union for `Split`?** — Switching on `split.type` narrows `split` so TypeScript enforces `memberIds` only on `'equal'` and `shares` only on `'exact' | 'percent'`.
7. **What does `noUncheckedIndexedAccess: true` do?** — Indexing an array or `Record<string, number>` returns `T | undefined`, forcing safe handling (e.g. `?? 0` in `balance.ts`).
8. **Why avoid `any` in `storage.ts`?** — `JSON.parse` returns `unknown` (typed explicitly as `const parsed: unknown`), and `isValidStorageData(data: unknown): data is SampleData` narrows it safely via a TypeScript type guard.
9. **Why use `as const` on `CATEGORIES`?** — It preserves literal string types (`'Food' | 'Travel' | ...`) so `type Category = (typeof CATEGORIES)[number]` derives the union automatically.

### Redux Toolkit
10. **Why define `useAppDispatch` and `useAppSelector`?** — They bind `AppDispatch` and `RootState` once in `src/app/hooks.ts` using `.withTypes<...>()` so components never import store types repeatedly.
11. **Why does `expensesSlice` mutate `state.expenses.push(...)`?** — RTK uses Immer under the hood, which turns mutations on draft state into immutable updates.
12. **Why do we copy `sampleDataJson` arrays in `getSampleDataClone()`?** — Prevents frozen/shared references from being mutated across tests or store initializations.

### Money Arithmetic & Algorithms
13. **Why not store rupees as floats like `1499.99`?** — `1499.99 * 100` in IEEE-754 is `149998.99999999997`. Parsing strings into integer paise avoids float drift completely.
14. **How does `calculateEqualSplit` handle ₹100 / 3?** — `Math.floor(10000 / 3) = 3333`, remainder `1`. After sorting IDs ascending (`m1`, `m2`, `m3`), `m1` gets `3334` paise (`₹33.34`) and `m2`, `m3` get `3333` (`₹33.33`).
15. **How does `calculatePercentSplit` handle ₹1,499.99 (33.33 / 33.33 / 33.34%)?** — `149999 * 3333 = 499946667` (`floor 49994`, rem `6667`); `149999 * 3334 = 500096666` (`floor 50009`, rem `6666`). Two remaining paise go to `m1` and `m2` (`49995`, `49995`, `50009`), summing to `149999`.
16. **Why do balances always sum to zero?** — Every expense adds `+amount` to `paidBy` and distributes shares summing to `amount` across participants, so `sum(paid) === sum(owed)` and `sum(paid - owed) === 0`.
17. **What happens if the payer is excluded from the split?** — They still receive `+amount` in `paidByMember`, while `owedByMember` only charges the split participants.
18. **How is Indian currency formatted?** — `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 })` formats `10000000` paise (`100000` rupees) as `₹1,00,000.00`.

### Validation, Persistence, Testing & Accessibility
19. **Why use `type="text" inputMode="decimal"` instead of `type="number"` for money?** — `type="number"` allows `e`/`+`, hides invalid text from `onChange` (`value` becomes `""`), and varies across browsers. Text input lets our plain TypeScript validator report exact errors like `"Amount must be more than ₹0"`.
20. **How does `validateDate` reject invalid dates like `2026-02-30`?** — It constructs `new Date(year, month - 1, day)` and checks that `getFullYear()`, `getMonth()`, and `getDate()` didn't roll over to March.
21. **What happens if `localStorage` has corrupted JSON or missing fields?** — `loadExpenses()` catches `JSON.parse` errors or `isValidStorageData` returning `false`, and falls back to `sample-data.json`.
22. **Why doesn't the category filter affect member balances?** — `calculateMemberBalances(members, expenses)` receives the full `expenses` array from Redux, never `visibleExpenses`.
23. **How does `ExpenseTable` stay usable at 360px?** — Below `720px`, CSS media queries switch `<table>` rows into stacked cards using `td::before { content: attr(data-label); }`, preserving semantic table markup while preventing horizontal overflow.
24. **Why not communicate balance status with color alone?** — Each card renders explicit text (`Gets back ₹X`, `Owes ₹X`, `Settled up`) alongside green/red/neutral color.
25. **How are tests structured?** — Pure unit tests in `src/utils/*.test.ts`, storage/Redux tests in `src/services/` & `src/features/`, and user-centric integration tests in `src/pages/*.test.tsx` using `userEvent` and `MemoryRouter`.

---

## 4. Live Coding Practice Exercises (Attempt Before Looking for Hints)

1. **Add a new expense category `"Utilities"`**:
   - *Relevant files*: `src/types/index.ts`, `src/utils/validation.test.ts`, `src/pages/ExpensesPage.test.tsx`.
   - *Task*: Add `"Utilities"` to the allowed categories and verify it appears in both the category filter and the Add Expense dropdown.
2. **Change the equal-split remainder rule to descending member ID order**:
   - *Relevant files*: `src/utils/split.ts`, `src/utils/split.test.ts`, `src/utils/balance.test.ts`.
   - *Task*: Update `calculateEqualSplit` so extra paise go to the last/highest member IDs first, and update affected tests.
3. **Add a description search filter on the Expenses page**:
   - *Relevant files*: `src/pages/ExpensesPage.tsx`, `src/components/CategoryFilter.tsx` (or a new search input).
   - *Task*: Filter visible expenses by case-insensitive substring match on `description` alongside the category filter, updating the visible total without altering balances.
4. **Enforce a minimum description length of 3 characters**:
   - *Relevant files*: `src/utils/validation.ts`, `src/utils/validation.test.ts`.
   - *Task*: Update `validateDescription` to reject trimmed strings shorter than 3 characters with a clear error message, and add unit tests.
5. **Add an optional `notes` field (max 120 chars) to expenses**:
   - *Relevant files*: `src/types/index.ts`, `src/services/storage.ts`, `src/utils/validation.ts`, `src/components/AddExpenseForm.tsx`, `src/components/ExpenseTable.tsx`.
   - *Task*: Add optional `notes?: string`, validate length if provided, persist safely in `localStorage` (preserving backwards compatibility with existing saved expenses), and display it in the table.
