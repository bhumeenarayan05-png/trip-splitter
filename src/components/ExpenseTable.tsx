import { Link } from 'react-router-dom'
import type { Expense, Member } from '../types'
import { formatINR } from '../utils/money'
import { formatSplitDescription } from '../utils/split'
import styles from './ExpenseTable.module.css'

interface ExpenseTableProps {
  readonly expenses: readonly Expense[]
  readonly members: readonly Member[]
  readonly onRequestDelete: (expense: Expense) => void
}

export function ExpenseTable({
  expenses,
  members,
  onRequestDelete,
}: ExpenseTableProps) {
  const memberNameById = new Map(members.map((m) => [m.id, m.name]))

  return (
    <div className={styles.wrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Description</th>
            <th scope="col">Category</th>
            <th scope="col">Paid by</th>
            <th scope="col" className={styles.numericHeader}>
              Amount
            </th>
            <th scope="col">Split</th>
            <th scope="col" className={styles.actionsHeader}>
              Action
            </th>
          </tr>
        </thead>
        <tbody>
          {expenses.map((expense) => {
            const payerName = memberNameById.get(expense.paidBy) ?? 'Unknown'
            return (
              <tr key={expense.id}>
                <td data-label="Date" className={styles.nowrap}>
                  {expense.date}
                </td>
                <td data-label="Description" className={styles.descriptionCell}>
                  {expense.description}
                </td>
                <td data-label="Category">
                  <span className={styles.badge}>{expense.category}</span>
                </td>
                <td data-label="Paid by">{payerName}</td>
                <td data-label="Amount" className={styles.amountCell}>
                  {formatINR(expense.amount)}
                </td>
                <td data-label="Split" className={styles.splitCell}>
                  {formatSplitDescription(expense.split)}
                </td>
                <td data-label="Action" className={styles.actionsCell}>
                  <div className={styles.actionButtons}>
                    <Link
                      to={`/expenses/${expense.id}/edit`}
                      className={styles.editButton}
                      aria-label={`Edit ${expense.description}`}
                    >
                      Edit
                    </Link>
                    <button
                      type="button"
                      className={styles.deleteButton}
                      onClick={() => onRequestDelete(expense)}
                      aria-label={`Delete ${expense.description}`}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
