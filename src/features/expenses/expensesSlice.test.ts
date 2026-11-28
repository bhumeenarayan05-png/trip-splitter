import { describe, it, expect, beforeEach } from 'vitest'
import { configureStore } from '@reduxjs/toolkit'
import { addExpense, deleteExpense, expensesReducer } from './expensesSlice'
import { STORAGE_KEY } from '../../services/storage'
import type { Expense } from '../../types'

describe('expensesSlice', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('adds an expense and persists to localStorage', () => {
    const store = configureStore({
      reducer: { expenses: expensesReducer },
    })

    const initialCount = store.getState().expenses.expenses.length
    const newExpense: Expense = {
      id: 'test-1',
      description: 'Coffee',
      amount: 25000,
      paidBy: 'm1',
      date: '2026-03-16',
      category: 'Food',
      split: { type: 'equal', memberIds: ['m1', 'm2'] },
    }

    store.dispatch(addExpense(newExpense))

    expect(store.getState().expenses.expenses).toHaveLength(initialCount + 1)
    const saved = localStorage.getItem(STORAGE_KEY)
    expect(saved).toContain('Coffee')
  })

  it('deletes an expense and persists to localStorage', () => {
    const store = configureStore({
      reducer: { expenses: expensesReducer },
    })

    const targetId = store.getState().expenses.expenses[0]?.id ?? 'e1'
    store.dispatch(deleteExpense(targetId))

    expect(
      store.getState().expenses.expenses.some((e) => e.id === targetId),
    ).toBe(false)
    const saved = localStorage.getItem(STORAGE_KEY)
    expect(saved).not.toContain(`"${targetId}"`)
  })
})
