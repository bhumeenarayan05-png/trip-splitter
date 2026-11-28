import { CATEGORIES, type Category, type Member } from '../types'
import { MAX_AMOUNT_PAISE, parseRupeesToPaiseDetailed } from './money'

export const MAX_DESCRIPTION_LENGTH = 60

export function getTodayDateString(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function validateDescription(raw: string): string | undefined {
  const trimmed = raw.trim()
  if (trimmed === '') {
    return 'Description is required'
  }
  if (trimmed.length > MAX_DESCRIPTION_LENGTH) {
    return `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer`
  }
  return undefined
}

export function validateAmount(raw: string): string | undefined {
  const parsed = parseRupeesToPaiseDetailed(raw)
  if (!parsed.ok) {
    switch (parsed.reason) {
      case 'empty':
        return 'Amount is required'
      case 'too_many_decimals':
        return 'Amount can have at most 2 decimal places'
      case 'invalid':
        return 'Enter a valid amount'
    }
  }

  if (parsed.paise <= 0) {
    return 'Amount must be more than ₹0'
  }

  if (parsed.paise > MAX_AMOUNT_PAISE) {
    return 'Amount cannot exceed ₹10,00,000'
  }

  return undefined
}

export function validatePaidBy(
  paidBy: string,
  members: readonly Member[],
): string | undefined {
  if (paidBy.trim() === '') {
    return 'Please select who paid'
  }
  const exists = members.some((m) => m.id === paidBy)
  if (!exists) {
    return 'Selected payer is not a valid trip member'
  }
  return undefined
}

function isValidCalendarDate(dateStr: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  )
}

export function validateDate(
  dateStr: string,
  todayStr: string = getTodayDateString(),
): string | undefined {
  const trimmed = dateStr.trim()
  if (trimmed === '') {
    return 'Date is required'
  }
  if (!isValidCalendarDate(trimmed)) {
    return 'Enter a valid date'
  }
  if (trimmed > todayStr) {
    return 'Future dates are not allowed'
  }
  return undefined
}

export function validateCategory(category: string): string | undefined {
  if (category.trim() === '') {
    return 'Category is required'
  }
  const isAllowed = (CATEGORIES as readonly string[]).includes(category)
  if (!isAllowed) {
    return 'Select a valid category'
  }
  return undefined
}

export function validateEqualSplit(
  selectedMemberIds: readonly string[],
): string | undefined {
  if (selectedMemberIds.length === 0) {
    return 'Select at least one member to split with'
  }
  return undefined
}

export interface SplitValidationResult {
  readonly fieldErrors: Record<string, string>
  readonly totalError?: string
}

export function validateExactSplit(
  totalPaise: number | null,
  exactInputs: Readonly<Record<string, string>>,
  memberIds: readonly string[],
): SplitValidationResult {
  const fieldErrors: Record<string, string> = {}
  let sumPaise = 0
  let hasFieldError = false

  for (const id of memberIds) {
    const raw = (exactInputs[id] ?? '').trim()
    if (raw === '') {
      continue
    }
    const parsed = parseRupeesToPaiseDetailed(raw)
    if (!parsed.ok) {
      hasFieldError = true
      fieldErrors[id] =
        parsed.reason === 'too_many_decimals'
          ? 'At most 2 decimal places'
          : 'Enter a valid amount'
      continue
    }
    if (parsed.paise < 0) {
      hasFieldError = true
      fieldErrors[id] = 'Share must be ₹0 or more'
      continue
    }
    sumPaise += parsed.paise
  }

  if (!hasFieldError && totalPaise !== null && totalPaise > 0) {
    if (sumPaise !== totalPaise) {
      return {
        fieldErrors,
        totalError: 'Exact shares must add up to the total expense amount',
      }
    }
  }

  return { fieldErrors }
}

const PERCENT_PATTERN = /^(-)?(\d+)(?:\.(\d+))?$/

/**
 * Parses a percentage string into integer basis points (100% = 10000).
 */
export function parsePercentToBasisPoints(
  raw: string,
):
  | { readonly ok: true; readonly basisPoints: number }
  | { readonly ok: false; readonly reason: 'empty' | 'invalid' | 'too_many_decimals' } {
  const trimmed = raw.trim()
  if (trimmed === '') {
    return { ok: false, reason: 'empty' }
  }
  const match = PERCENT_PATTERN.exec(trimmed)
  if (!match) {
    return { ok: false, reason: 'invalid' }
  }
  const sign = match[1] === '-' ? -1 : 1
  const whole = match[2] ?? '0'
  const frac = match[3] ?? ''
  if (frac.length > 2) {
    return { ok: false, reason: 'too_many_decimals' }
  }
  const basisPoints = sign * (Number(whole) * 100 + Number(frac.padEnd(2, '0')))
  if (!Number.isSafeInteger(basisPoints)) {
    return { ok: false, reason: 'invalid' }
  }
  return { ok: true, basisPoints }
}

export function validatePercentSplit(
  percentInputs: Readonly<Record<string, string>>,
  memberIds: readonly string[],
): SplitValidationResult {
  const fieldErrors: Record<string, string> = {}
  let sumBasisPoints = 0
  let hasFieldError = false

  for (const id of memberIds) {
    const raw = (percentInputs[id] ?? '').trim()
    if (raw === '') {
      continue
    }
    const parsed = parsePercentToBasisPoints(raw)
    if (!parsed.ok) {
      hasFieldError = true
      fieldErrors[id] =
        parsed.reason === 'too_many_decimals'
          ? 'At most 2 decimal places'
          : 'Enter a valid percentage'
      continue
    }
    if (parsed.basisPoints < 0 || parsed.basisPoints > 10_000) {
      hasFieldError = true
      fieldErrors[id] = 'Percentage must be between 0 and 100'
      continue
    }
    sumBasisPoints += parsed.basisPoints
  }

  if (!hasFieldError && sumBasisPoints !== 10_000) {
    return {
      fieldErrors,
      totalError: 'Percentages must total exactly 100%',
    }
  }

  return { fieldErrors }
}

export interface ExpenseFormValues {
  readonly description: string
  readonly amount: string
  readonly paidBy: string
  readonly date: string
  readonly category: Category | ''
  readonly splitType: 'equal' | 'exact' | 'percent'
  readonly equalMemberIds: readonly string[]
  readonly exactInputs: Readonly<Record<string, string>>
  readonly percentInputs: Readonly<Record<string, string>>
}

export interface ExpenseFormErrors {
  readonly description?: string
  readonly amount?: string
  readonly paidBy?: string
  readonly date?: string
  readonly category?: string
  readonly equalSplit?: string
  readonly exactFields: Record<string, string>
  readonly exactTotal?: string
  readonly percentFields: Record<string, string>
  readonly percentTotal?: string
}

export function validateExpenseForm(
  values: ExpenseFormValues,
  members: readonly Member[],
  todayStr: string = getTodayDateString(),
): { readonly isValid: boolean; readonly errors: ExpenseFormErrors } {
  const description = validateDescription(values.description)
  const amount = validateAmount(values.amount)
  const paidBy = validatePaidBy(values.paidBy, members)
  const date = validateDate(values.date, todayStr)
  const category = validateCategory(values.category)

  const memberIds = members.map((m) => m.id)
  const parsedAmount = parseRupeesToPaiseDetailed(values.amount)
  const totalPaise =
    parsedAmount.ok && parsedAmount.paise > 0 ? parsedAmount.paise : null

  let equalSplit: string | undefined
  let exactFields: Record<string, string> = {}
  let exactTotal: string | undefined
  let percentFields: Record<string, string> = {}
  let percentTotal: string | undefined

  if (values.splitType === 'equal') {
    equalSplit = validateEqualSplit(values.equalMemberIds)
  } else if (values.splitType === 'exact') {
    const exactRes = validateExactSplit(totalPaise, values.exactInputs, memberIds)
    exactFields = exactRes.fieldErrors
    exactTotal = exactRes.totalError
  } else {
    const percentRes = validatePercentSplit(values.percentInputs, memberIds)
    percentFields = percentRes.fieldErrors
    percentTotal = percentRes.totalError
  }

  const errors: ExpenseFormErrors = {
    description,
    amount,
    paidBy,
    date,
    category,
    equalSplit,
    exactFields,
    exactTotal,
    percentFields,
    percentTotal,
  }

  const isValid =
    !description &&
    !amount &&
    !paidBy &&
    !date &&
    !category &&
    !equalSplit &&
    Object.keys(exactFields).length === 0 &&
    !exactTotal &&
    Object.keys(percentFields).length === 0 &&
    !percentTotal

  return { isValid, errors }
}
