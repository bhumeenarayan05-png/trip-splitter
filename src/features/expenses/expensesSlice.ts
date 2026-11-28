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
    updateExpense(state, action: PayloadAction<Expense>) {
      const index = state.expenses.findIndex((e) => e.id === action.payload.id)
      if (index !== -1) {
        state.expenses[index] = action.payload
        saveExpenses({ members: state.members, expenses: state.expenses })
      }
    },
    deleteExpense(state, action: PayloadAction<string>) {
      state.expenses = state.expenses.filter((e) => e.id !== action.payload)
      saveExpenses({ members: state.members, expenses: state.expenses })
    },
    addMember(state, action: PayloadAction<Member>) {
      state.members.push(action.payload)
      saveExpenses({ members: state.members, expenses: state.expenses })
    },
  },
})

export const { addExpense, updateExpense, deleteExpense, addMember } =
  expensesSlice.actions
export const expensesReducer = expensesSlice.reducer
