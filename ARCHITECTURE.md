# Architecture — Trip Splitter

## Directory Structure

```text
src/
├── app/
│   ├── store.ts              # Redux Toolkit store + RootState & AppDispatch
│   └── hooks.ts              # Typed useAppDispatch & useAppSelector
├── components/
│   ├── Navbar.tsx            # Top navigation with active route indicator
│   ├── BalanceSummary.tsx    # Displays all 5 member balances
│   ├── CategoryFilter.tsx    # Category dropdown + visible expense count/total
│   ├── ExpenseTable.tsx      # Semantic table (cards on <720px viewports)
│   ├── EmptyState.tsx        # Empty & no-filter-match states
│   ├── ConfirmDialog.tsx     # Accessible modal for delete confirmation
│   └── AddExpenseForm.tsx    # Controlled form with 3 split modes
├── pages/
│   ├── ExpensesPage.tsx      # Route /
│   ├── AddExpensePage.tsx    # Route /expenses/new
│   └── NotFoundPage.tsx      # Fallback 404 route
├── features/
│   └── expenses/
│       └── expensesSlice.ts  # Redux slice (addExpense, deleteExpense)
├── services/
│   └── storage.ts            # localStorage load/save + runtime schema guard
├── utils/
│   ├── money.ts              # Rupee string -> integer paise, INR formatting
│   ├── split.ts              # Equal, exact, and percentage split engines
│   ├── balance.ts            # Member balance aggregation (paid - owed)
│   └── validation.ts         # Pure TypeScript form & field validators
├── data/
│   └── sample-data.json      # Official 5 members & 6 Goa trip expenses
└── types/
    └── index.ts              # Interfaces & Split discriminated union
```

## Data & Calculation Flow

1. **Startup**: `expensesSlice` calls `loadExpenses()` from `src/services/storage.ts`. If `localStorage` is empty, malformed JSON, or fails `isValidStorageData()`, it clones `src/data/sample-data.json`.
2. **Add Expense**: `AddExpenseForm` validates all inputs via `validateExpenseForm()`, converts rupees to integer paise with `parseRupeesToPaiseDetailed()`, dispatches `addExpense(expense)`, and navigates to `/`.
3. **Delete Expense**: `ExpensesPage` opens `ConfirmDialog`, dispatches `deleteExpense(id)` on confirmation, and Redux persists the updated array to `localStorage`.
4. **Balances**: `ExpensesPage` calls `calculateMemberBalances(members, expenses)` on the unfiltered `expenses` array. `calculateExpenseShares()` switches on `expense.split.type` (`equal` | `exact` | `percent`) so balances always sum to `0`.
