import { AddExpenseForm } from '../components/AddExpenseForm'
import styles from './AddExpensePage.module.css'

export function AddExpensePage() {
  return (
    <div className={styles.page}>
      <h1 className={styles.pageTitle}>Add Expense</h1>
      <AddExpenseForm />
    </div>
  )
}
