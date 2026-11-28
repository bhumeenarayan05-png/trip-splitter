import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import { describe, it, expect } from 'vitest'
import { store } from '../app/store'
import App from '../App'

describe('App setup smoke test', () => {
  it('renders the navbar with Trip Splitter brand', () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <App />
        </MemoryRouter>
      </Provider>,
    )

    expect(screen.getByText('Trip Splitter')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Expenses' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Add Expense' })).toBeInTheDocument()
  })
})
