import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../app/hooks'
import { addMember, deleteExpense } from '../features/expenses/expensesSlice'
import type {
  CategoryFilter as CategoryFilterValue,
  Expense,
  Member,
} from '../types'
import {
  calculateMemberBalances,
  calculateSettlements,
} from '../utils/balance'
import { formatINR } from '../utils/money'
import { BalanceSummary } from '../components/BalanceSummary'
import { CategoryFilter } from '../components/CategoryFilter'
import { ExpenseTable } from '../components/ExpenseTable'
import { EmptyState } from '../components/EmptyState'
import { ConfirmDialog } from '../components/ConfirmDialog'
import styles from './ExpensesPage.module.css'

interface LocationState {
  readonly successMessage?: string
}

export function ExpensesPage() {
  const dispatch = useAppDispatch()
  const members = useAppSelector((state) => state.expenses.members)
  const expenses = useAppSelector((state) => state.expenses.expenses)

  const location = useLocation()
  const navigate = useNavigate()
  const locationState = location.state as LocationState | null

  const [selectedCategory, setSelectedCategory] =
    useState<CategoryFilterValue>('All')
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(
    locationState?.successMessage ?? null,
  )

  useEffect(() => {
    if (locationState?.successMessage) {
      setSuccessMessage(locationState.successMessage)
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [locationState, location.pathname, navigate])

  useEffect(() => {
    if (!successMessage) return
    const timer = window.setTimeout(() => {
      setSuccessMessage(null)
    }, 5000)
    return () => window.clearTimeout(timer)
  }, [successMessage])

  const balances = useMemo(
    () => calculateMemberBalances(members, expenses),
    [members, expenses],
  )

  const settlements = useMemo(
    () => calculateSettlements(balances),
    [balances],
  )

  const visibleExpenses = useMemo(() => {
    const filtered =
      selectedCategory === 'All'
        ? expenses
        : expenses.filter((expense) => expense.category === selectedCategory)

    return [...filtered].sort((a, b) => b.date.localeCompare(a.date))
  }, [expenses, selectedCategory])

  const filteredTotalPaise = useMemo(
    () => visibleExpenses.reduce((sum, expense) => sum + expense.amount, 0),
    [visibleExpenses],
  )

  const handleConfirmDelete = () => {
    if (!deleteTarget) return
    dispatch(deleteExpense(deleteTarget.id))
    setDeleteTarget(null)
  }

  const handleAddMember = (member: Member) => {
    dispatch(addMember(member))
    setSuccessMessage(`Added member "${member.name}"`)
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.pageTitle}>Goa Trip Expenses</h1>

      {successMessage && (
        <div role="status" className={styles.toast}>
          <span>{successMessage}</span>
          <button
            type="button"
            className={styles.toastClose}
            onClick={() => setSuccessMessage(null)}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}

      <BalanceSummary
        members={members}
        balances={balances}
        settlements={settlements}
        onAddMember={handleAddMember}
      />

      <section aria-labelledby="expenses-heading">
        <h2 id="expenses-heading" className={styles.sectionHeading}>
          Expenses
        </h2>

        <CategoryFilter
          selected={selectedCategory}
          onChange={setSelectedCategory}
          totalPaise={filteredTotalPaise}
          visibleCount={visibleExpenses.length}
        />

        {expenses.length === 0 ? (
          <EmptyState variant="no-expenses" />
        ) : visibleExpenses.length === 0 ? (
          <EmptyState
            variant="no-matches"
            selectedCategory={selectedCategory}
            onResetFilter={() => setSelectedCategory('All')}
          />
        ) : (
          <ExpenseTable
            expenses={visibleExpenses}
            members={members}
            onRequestDelete={setDeleteTarget}
          />
        )}
      </section>

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        title="Delete Expense"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.description}" (${formatINR(deleteTarget.amount)})?`
            : ''
        }
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
