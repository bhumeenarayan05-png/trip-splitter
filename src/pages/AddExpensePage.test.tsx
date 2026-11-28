import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import { describe, it, expect, beforeEach } from 'vitest'
import { expensesReducer } from '../features/expenses/expensesSlice'
import App from '../App'
import { STORAGE_KEY } from '../services/storage'

function renderAddExpensePage() {
  const store = configureStore({
    reducer: { expenses: expensesReducer },
  })
  return {
    store,
    ...render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/expenses/new']}>
          <App />
        </MemoryRouter>
      </Provider>,
    ),
  }
}

describe('AddExpensePage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('shows validation errors on invalid submission and does not save', async () => {
    const user = userEvent.setup()
    const { store } = renderAddExpensePage()
    const initialCount = store.getState().expenses.expenses.length

    // Uncheck all members for equal split as well
    for (const name of ['Aarav', 'Diya', 'Kabir', 'Meera', 'Rohan']) {
      await user.click(screen.getByLabelText(name))
    }

    await user.type(screen.getByLabelText('Amount (₹)'), '-25')
    await user.click(screen.getByRole('button', { name: 'Save Expense' }))

    expect(screen.getByText('Description is required')).toBeInTheDocument()
    expect(screen.getByText('Amount must be more than ₹0')).toBeInTheDocument()
    expect(screen.getByText('Please select who paid')).toBeInTheDocument()
    expect(screen.getByText('Category is required')).toBeInTheDocument()
    expect(
      screen.getByText('Select at least one member to split with'),
    ).toBeInTheDocument()

    expect(store.getState().expenses.expenses).toHaveLength(initialCount)
  })

  it('shows remaining amount for exact split and validates exact total', async () => {
    const user = userEvent.setup()
    renderAddExpensePage()

    await user.type(screen.getByLabelText('Amount (₹)'), '100')
    await user.click(screen.getByLabelText('Exact amounts'))

    await user.type(screen.getByLabelText('Aarav (₹)'), '40')
    await user.type(screen.getByLabelText('Diya (₹)'), '30')
    await user.type(screen.getByLabelText('Kabir (₹)'), '17.50')

    expect(screen.getByText('₹12.50 left to assign.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Save Expense' }))
    expect(
      screen.getByText('Exact shares must add up to the total expense amount'),
    ).toBeInTheDocument()
  })

  it('submits a valid expense, navigates to Expenses page, shows success message, and persists', async () => {
    const user = userEvent.setup()
    renderAddExpensePage()

    await user.type(screen.getByLabelText('Description'), 'Ferry tickets')
    await user.type(screen.getByLabelText('Amount (₹)'), '1500')
    await user.selectOptions(screen.getByLabelText('Paid by'), 'm2')
    await user.selectOptions(screen.getByLabelText('Category'), 'Travel')

    await user.click(screen.getByRole('button', { name: 'Save Expense' }))

    expect(
      await screen.findByRole('heading', { name: 'Goa Trip Expenses' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Added "Ferry tickets"')
    expect(screen.getByText('Ferry tickets')).toBeInTheDocument()
    expect(localStorage.getItem(STORAGE_KEY)).toContain('Ferry tickets')
  })

  it('navigates back on Cancel without saving', async () => {
    const user = userEvent.setup()
    const { store } = renderAddExpensePage()
    const initialCount = store.getState().expenses.expenses.length

    await user.type(screen.getByLabelText('Description'), 'Unsaved item')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(
      await screen.findByRole('heading', { name: 'Goa Trip Expenses' }),
    ).toBeInTheDocument()
    expect(store.getState().expenses.expenses).toHaveLength(initialCount)
    expect(screen.queryByText('Unsaved item')).not.toBeInTheDocument()
  })
})
