import { Link } from 'react-router-dom'
import styles from './EmptyState.module.css'

interface EmptyStateProps {
  readonly variant: 'no-expenses' | 'no-matches'
  readonly selectedCategory?: string
  readonly onResetFilter?: () => void
}

export function EmptyState({
  variant,
  selectedCategory,
  onResetFilter,
}: EmptyStateProps) {
  if (variant === 'no-expenses') {
    return (
      <div className={styles.container}>
        <p className={styles.title}>No expenses recorded yet</p>
        <p className={styles.subtitle}>
          Add your first Goa trip expense to start tracking balances.
        </p>
        <Link to="/expenses/new" className={styles.actionButton}>
          Add Expense
        </Link>
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <p className={styles.title}>
        No expenses found in {selectedCategory ?? 'this category'}
      </p>
      <p className={styles.subtitle}>
        Try another category or return to the full expense list.
      </p>
      {onResetFilter && (
        <button
          type="button"
          className={styles.actionButton}
          onClick={onResetFilter}
        >
          Show All Expenses
        </button>
      )}
    </div>
  )
}
