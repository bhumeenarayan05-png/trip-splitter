import { Link, useParams } from 'react-router-dom'
import { useAppSelector } from '../app/hooks'
import { AddExpenseForm } from '../components/AddExpenseForm'
import styles from './AddExpensePage.module.css'

export function EditExpensePage() {
  const { id } = useParams<{ id: string }>()
  const expense = useAppSelector((state) =>
    state.expenses.expenses.find((e) => e.id === id),
  )

  if (!expense) {
    return (
      <div className={styles.page}>
        <h1 className={styles.pageTitle}>Expense Not Found</h1>
        <p style={{ marginBottom: '1rem', color: 'var(--color-text-secondary)' }}>
          The expense you are trying to edit could not be found.
        </p>
        <Link to="/" style={{ color: 'var(--color-primary)', fontWeight: 500 }}>
          Back to Expenses
        </Link>
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.pageTitle}>Edit Expense</h1>
      <AddExpenseForm initialExpense={expense} />
    </div>
  )
}
