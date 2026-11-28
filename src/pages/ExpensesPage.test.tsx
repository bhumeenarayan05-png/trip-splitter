import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import { describe, it, expect, beforeEach } from 'vitest'
import { expensesReducer } from '../features/expenses/expensesSlice'
import App from '../App'
import { STORAGE_KEY } from '../services/storage'
import sampleData from '../data/sample-data.json'

import type { SampleData } from '../types'

function renderApp(
  initialEntries: string[] = ['/'],
  preloadedExpenses?: SampleData,
) {
  const store = configureStore({
    reducer: { expenses: expensesReducer },
    ...(preloadedExpenses ? { preloadedState: { expenses: preloadedExpenses } } : {}),
  })
  return {
    store,
    ...render(
      <Provider store={store}>
        <MemoryRouter initialEntries={initialEntries}>
          <App />
        </MemoryRouter>
      </Provider>,
    ),
  }
}

describe('ExpensesPage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renders all 5 member balances and 6 expenses sorted newest-first', () => {
    renderApp()

    const balancesSection = screen.getByRole('region', {
      name: 'Member Balances',
    })
    expect(within(balancesSection).getByText('Aarav')).toBeInTheDocument()
    expect(
      within(balancesSection).getByText('Gets back ₹18,554.20'),
    ).toBeInTheDocument()
    expect(
      within(balancesSection).getByText('Owes ₹3,695.78'),
    ).toBeInTheDocument()
    expect(
      within(balancesSection).getByText('Gets back ₹554.08'),
    ).toBeInTheDocument()
    expect(
      within(balancesSection).getByText('Owes ₹8,112.50'),
    ).toBeInTheDocument()
    expect(
      within(balancesSection).getByText('Owes ₹7,300.00'),
    ).toBeInTheDocument()

    const table = screen.getByRole('table')
    const rows = within(table).getAllByRole('row')
    // Header row + 6 expense rows
    expect(rows).toHaveLength(7)
    // Newest expense (2026-03-15) should be first data row
    expect(rows[1]).toHaveTextContent('Airport cab')
    expect(rows[1]).toHaveTextContent('2026-03-15')
  })

  it('filters expenses by category and updates visible total without changing balances', async () => {
    const user = userEvent.setup()
    renderApp()

    const select = screen.getByLabelText('Filter by category')
    await user.selectOptions(select, 'Food')

    expect(screen.getByText('2 expenses')).toBeInTheDocument()
    expect(screen.getByText('₹4,250.00')).toBeInTheDocument()
    expect(screen.getByText('Beach shack dinner')).toBeInTheDocument()
    expect(screen.getByText('Groceries')).toBeInTheDocument()
    expect(screen.queryByText('Villa booking')).not.toBeInTheDocument()

    // Member balances remain calculated on all expenses
    expect(screen.getByText('Gets back ₹18,554.20')).toBeInTheDocument()
  })

  it('shows empty state when no expenses match category and allows resetting filter', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.selectOptions(screen.getByLabelText('Filter by category'), 'Other')
    expect(
      screen.getByText('No expenses found in Other'),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Show All Expenses' }))
    expect(screen.getByText('6 expenses')).toBeInTheDocument()
  })

  it('shows empty state when no expenses exist at all', () => {
    renderApp(['/'], {
      members: sampleData.members.map((m) => ({ ...m })),
      expenses: [],
    })

    expect(screen.getByText('No expenses recorded yet')).toBeInTheDocument()
    expect(screen.getAllByText('Settled up')).toHaveLength(5)
  })

  it('confirms before deleting an expense and updates balances & localStorage', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.click(
      screen.getByRole('button', { name: 'Delete Airport cab' }),
    )

    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent('Airport cab')

    // Cancel keeps the expense
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByText('Airport cab')).toBeInTheDocument()

    // Confirm removes the expense
    await user.click(
      screen.getByRole('button', { name: 'Delete Airport cab' }),
    )
    const confirmDialog = screen.getByRole('dialog')
    await user.click(
      within(confirmDialog).getByRole('button', { name: 'Delete' }),
    )

    expect(screen.queryByText('Airport cab')).not.toBeInTheDocument()
    expect(screen.getByText('5 expenses')).toBeInTheDocument()
    expect(localStorage.getItem(STORAGE_KEY)).not.toContain('Airport cab')
  })
})
