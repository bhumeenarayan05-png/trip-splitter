import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import type { Expense, Member } from '../../types'
import { loadExpenses, saveExpenses } from '../../services/storage'

interface ExpensesState {
  members: Member[]
  expenses: Expense[]
}

const persisted = loadExpenses()

const initialState: ExpensesState = {
  members: [...persisted.members],
  expenses: [...persisted.expenses],
}

const expensesSlice = createSlice({
  name: 'expenses',
  initialState,
  reducers: {
    addExpense(state, action: PayloadAction<Expense>) {
      state.expenses.push(action.payload)
      saveExpenses({ members: state.members, expenses: state.expenses })
    },
    deleteExpense(state, action: PayloadAction<string>) {
      state.expenses = state.expenses.filter((e) => e.id !== action.payload)
      saveExpenses({ members: state.members, expenses: state.expenses })
    },
  },
})

export const { addExpense, deleteExpense } = expensesSlice.actions
export const expensesReducer = expensesSlice.reducer
