import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../app/hooks'
import { addExpense, updateExpense } from '../features/expenses/expensesSlice'
import { CATEGORIES, type Category, type Expense, type Split } from '../types'
import {
  formatINR,
  formatPaiseToRupees,
  parseRupeesToPaiseDetailed,
} from '../utils/money'
import {
  getTodayDateString,
  parsePercentToBasisPoints,
  validateExpenseForm,
  type ExpenseFormErrors,
} from '../utils/validation'
import styles from './AddExpenseForm.module.css'

interface AddExpenseFormProps {
  readonly initialExpense?: Expense
}

function createExpenseId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID()
  }
  return `exp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function AddExpenseForm({ initialExpense }: AddExpenseFormProps) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const members = useAppSelector((state) => state.expenses.members)
  const isEditing = initialExpense !== undefined

  const [description, setDescription] = useState(
    initialExpense?.description ?? '',
  )
  const [amount, setAmount] = useState(
    initialExpense ? formatPaiseToRupees(initialExpense.amount) : '',
  )
  const [paidBy, setPaidBy] = useState(initialExpense?.paidBy ?? '')
  const [date, setDate] = useState(
    initialExpense?.date ?? getTodayDateString(),
  )
  const [category, setCategory] = useState<Category | ''>(
    initialExpense?.category ?? '',
  )
  const [splitType, setSplitType] = useState<'equal' | 'exact' | 'percent'>(
    initialExpense?.split.type ?? 'equal',
  )
  const [equalMemberIds, setEqualMemberIds] = useState<string[]>(() => {
    if (initialExpense?.split.type === 'equal') {
      return [...initialExpense.split.memberIds]
    }
    return members.map((m) => m.id)
  })
  const [exactInputs, setExactInputs] = useState<Record<string, string>>(() => {
    if (initialExpense?.split.type !== 'exact') return {}
    const initial: Record<string, string> = {}
    for (const [id, paise] of Object.entries(initialExpense.split.shares)) {
      initial[id] = paise > 0 ? formatPaiseToRupees(paise) : ''
    }
    return initial
  })
  const [percentInputs, setPercentInputs] = useState<Record<string, string>>(
    () => {
      if (initialExpense?.split.type !== 'percent') return {}
      const initial: Record<string, string> = {}
      for (const [id, pct] of Object.entries(initialExpense.split.shares)) {
        initial[id] = pct > 0 ? String(pct) : ''
      }
      return initial
    },
  )
  const [errors, setErrors] = useState<ExpenseFormErrors>({
    exactFields: {},
    percentFields: {},
  })

  const handleToggleEqualMember = (memberId: string) => {
    setEqualMemberIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId],
    )
  }

  const handleExactChange = (memberId: string, value: string) => {
    setExactInputs((prev) => ({ ...prev, [memberId]: value }))
  }

  const handlePercentChange = (memberId: string, value: string) => {
    setPercentInputs((prev) => ({ ...prev, [memberId]: value }))
  }

  // Compute live exact remaining/over status
  const parsedExpenseAmount = parseRupeesToPaiseDetailed(amount)
  const totalPaise =
    parsedExpenseAmount.ok && parsedExpenseAmount.paise > 0
      ? parsedExpenseAmount.paise
      : null

  let exactAssignedPaise = 0
  let exactInputsValid = true
  for (const member of members) {
    const raw = (exactInputs[member.id] ?? '').trim()
    if (raw === '') continue
    const parsed = parseRupeesToPaiseDetailed(raw)
    if (!parsed.ok || parsed.paise < 0) {
      exactInputsValid = false
      break
    }
    exactAssignedPaise += parsed.paise
  }

  let percentAssignedBasisPoints = 0
  let percentInputsValid = true
  for (const member of members) {
    const raw = (percentInputs[member.id] ?? '').trim()
    if (raw === '') continue
    const parsed = parsePercentToBasisPoints(raw)
    if (!parsed.ok || parsed.basisPoints < 0 || parsed.basisPoints > 10_000) {
      percentInputsValid = false
      break
    }
    percentAssignedBasisPoints += parsed.basisPoints
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const validation = validateExpenseForm(
      {
        description,
        amount,
        paidBy,
        date,
        category,
        splitType,
        equalMemberIds,
        exactInputs,
        percentInputs,
      },
      members,
    )

    setErrors(validation.errors)
    if (!validation.isValid) {
      return
    }

    const amountResult = parseRupeesToPaiseDetailed(amount)
    if (!amountResult.ok || category === '') {
      return
    }

    let split: Split
    if (splitType === 'equal') {
      split = {
        type: 'equal',
        memberIds: [...equalMemberIds],
      }
    } else if (splitType === 'exact') {
      const shares: Record<string, number> = {}
      for (const member of members) {
        const raw = (exactInputs[member.id] ?? '').trim()
        if (raw === '') {
          shares[member.id] = 0
        } else {
          const parsed = parseRupeesToPaiseDetailed(raw)
          shares[member.id] = parsed.ok ? parsed.paise : 0
        }
      }
      split = { type: 'exact', shares }
    } else {
      const shares: Record<string, number> = {}
      for (const member of members) {
        const raw = (percentInputs[member.id] ?? '').trim()
        if (raw === '') {
          shares[member.id] = 0
        } else {
          const parsed = parsePercentToBasisPoints(raw)
          shares[member.id] = parsed.ok ? parsed.basisPoints / 100 : 0
        }
      }
      split = { type: 'percent', shares }
    }

    const savedExpense: Expense = {
      id: initialExpense?.id ?? createExpenseId(),
      description: description.trim(),
      amount: amountResult.paise,
      paidBy,
      date: date.trim(),
      category,
      split,
    }

    if (isEditing) {
      dispatch(updateExpense(savedExpense))
      navigate('/', {
        state: { successMessage: `Updated "${savedExpense.description}"` },
      })
    } else {
      dispatch(addExpense(savedExpense))
      navigate('/', {
        state: { successMessage: `Added "${savedExpense.description}"` },
      })
    }
  }

  const renderExactRemaining = () => {
    if (totalPaise === null || !exactInputsValid) return null
    const diff = totalPaise - exactAssignedPaise
    if (diff > 0) {
      return (
        <p className={styles.helperText}>
          {formatINR(diff)} left to assign.
        </p>
      )
    }
    if (diff < 0) {
      return (
        <p className={styles.helperTextWarn}>
          {formatINR(Math.abs(diff))} over the expense amount.
        </p>
      )
    }
    return (
      <p className={styles.helperTextOk}>Exact total matched (100% assigned).</p>
    )
  }

  const renderPercentRemaining = () => {
    if (!percentInputsValid) return null
    const diff = 10_000 - percentAssignedBasisPoints
    if (diff > 0) {
      return (
        <p className={styles.helperText}>
          {(diff / 100).toFixed(2)}% left to assign.
        </p>
      )
    }
    if (diff < 0) {
      return (
        <p className={styles.helperTextWarn}>
          {(Math.abs(diff) / 100).toFixed(2)}% over 100%.
        </p>
      )
    }
    return <p className={styles.helperTextOk}>100.00% assigned.</p>
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.field}>
        <label htmlFor="expense-description" className={styles.label}>
          Description
        </label>
        <input
          id="expense-description"
          type="text"
          className={styles.input}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g. Beach shack dinner"
          aria-invalid={Boolean(errors.description)}
          aria-describedby={
            errors.description ? 'expense-description-error' : undefined
          }
        />
        {errors.description && (
          <p
            id="expense-description-error"
            className={styles.error}
            role="alert"
          >
            {errors.description}
          </p>
        )}
      </div>

      <div className={styles.row}>
        <div className={styles.field}>
          <label htmlFor="expense-amount" className={styles.label}>
            Amount (₹)
          </label>
          <input
            id="expense-amount"
            type="text"
            inputMode="decimal"
            className={styles.input}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            aria-invalid={Boolean(errors.amount)}
            aria-describedby={
              errors.amount ? 'expense-amount-error' : undefined
            }
          />
          {errors.amount && (
            <p id="expense-amount-error" className={styles.error} role="alert">
              {errors.amount}
            </p>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor="expense-date" className={styles.label}>
            Date
          </label>
          <input
            id="expense-date"
            type="date"
            className={styles.input}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-invalid={Boolean(errors.date)}
            aria-describedby={errors.date ? 'expense-date-error' : undefined}
          />
          {errors.date && (
            <p id="expense-date-error" className={styles.error} role="alert">
              {errors.date}
            </p>
          )}
        </div>
      </div>

      <div className={styles.row}>
        <div className={styles.field}>
          <label htmlFor="expense-paid-by" className={styles.label}>
            Paid by
          </label>
          <select
            id="expense-paid-by"
            className={styles.select}
            value={paidBy}
            onChange={(e) => setPaidBy(e.target.value)}
            aria-invalid={Boolean(errors.paidBy)}
            aria-describedby={
              errors.paidBy ? 'expense-paid-by-error' : undefined
            }
          >
            <option value="">Select who paid</option>
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>
          {errors.paidBy && (
            <p id="expense-paid-by-error" className={styles.error} role="alert">
              {errors.paidBy}
            </p>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor="expense-category" className={styles.label}>
            Category
          </label>
          <select
            id="expense-category"
            className={styles.select}
            value={category}
            onChange={(e) => setCategory(e.target.value as Category | '')}
            aria-invalid={Boolean(errors.category)}
            aria-describedby={
              errors.category ? 'expense-category-error' : undefined
            }
          >
            <option value="">Select category</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          {errors.category && (
            <p
              id="expense-category-error"
              className={styles.error}
              role="alert"
            >
              {errors.category}
            </p>
          )}
        </div>
      </div>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Split type</legend>
        <div className={styles.radioGroup}>
          <label className={styles.radioLabel}>
            <input
              type="radio"
              name="splitType"
              value="equal"
              checked={splitType === 'equal'}
              onChange={() => setSplitType('equal')}
            />
            <span>Equal</span>
          </label>
          <label className={styles.radioLabel}>
            <input
              type="radio"
              name="splitType"
              value="exact"
              checked={splitType === 'exact'}
              onChange={() => setSplitType('exact')}
            />
            <span>Exact amounts</span>
          </label>
          <label className={styles.radioLabel}>
            <input
              type="radio"
              name="splitType"
              value="percent"
              checked={splitType === 'percent'}
              onChange={() => setSplitType('percent')}
            />
            <span>Percentages</span>
          </label>
        </div>

        {splitType === 'equal' && (
          <div className={styles.splitPanel}>
            <p className={styles.panelHint}>
              Select members included in this expense:
            </p>
            <div className={styles.checkboxList}>
              {members.map((member) => (
                <label key={member.id} className={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={equalMemberIds.includes(member.id)}
                    onChange={() => handleToggleEqualMember(member.id)}
                  />
                  <span>{member.name}</span>
                </label>
              ))}
            </div>
            {errors.equalSplit && (
              <p className={styles.error} role="alert">
                {errors.equalSplit}
              </p>
            )}
          </div>
        )}

        {splitType === 'exact' && (
          <div className={styles.splitPanel}>
            <div className={styles.shareList}>
              {members.map((member) => {
                const fieldError = errors.exactFields[member.id]
                return (
                  <div key={member.id} className={styles.shareItem}>
                    <div className={styles.shareRow}>
                      <label
                        htmlFor={`exact-${member.id}`}
                        className={styles.shareLabel}
                      >
                        {member.name} (₹)
                      </label>
                      <input
                        id={`exact-${member.id}`}
                        type="text"
                        inputMode="decimal"
                        className={styles.shareInput}
                        value={exactInputs[member.id] ?? ''}
                        onChange={(e) =>
                          handleExactChange(member.id, e.target.value)
                        }
                        placeholder="0.00"
                        aria-invalid={Boolean(fieldError)}
                      />
                    </div>
                    {fieldError && (
                      <p className={styles.error} role="alert">
                        {fieldError}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
            {renderExactRemaining()}
            {errors.exactTotal && (
              <p className={styles.error} role="alert">
                {errors.exactTotal}
              </p>
            )}
          </div>
        )}

        {splitType === 'percent' && (
          <div className={styles.splitPanel}>
            <div className={styles.shareList}>
              {members.map((member) => {
                const fieldError = errors.percentFields[member.id]
                return (
                  <div key={member.id} className={styles.shareItem}>
                    <div className={styles.shareRow}>
                      <label
                        htmlFor={`percent-${member.id}`}
                        className={styles.shareLabel}
                      >
                        {member.name} (%)
                      </label>
                      <input
                        id={`percent-${member.id}`}
                        type="text"
                        inputMode="decimal"
                        className={styles.shareInput}
                        value={percentInputs[member.id] ?? ''}
                        onChange={(e) =>
                          handlePercentChange(member.id, e.target.value)
                        }
                        placeholder="0"
                        aria-invalid={Boolean(fieldError)}
                      />
                    </div>
                    {fieldError && (
                      <p className={styles.error} role="alert">
                        {fieldError}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
            {renderPercentRemaining()}
            {errors.percentTotal && (
              <p className={styles.error} role="alert">
                {errors.percentTotal}
              </p>
            )}
          </div>
        )}
      </fieldset>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.cancelButton}
          onClick={() => navigate('/')}
        >
          Cancel
        </button>
        <button type="submit" className={styles.saveButton}>
          {isEditing ? 'Save Changes' : 'Save Expense'}
        </button>
      </div>
    </form>
  )
}
