// ----- Members -----

export interface Member {
  readonly id: string
  readonly name: string
}

// ----- Split Types (Discriminated Union) -----

export interface EqualSplit {
  readonly type: 'equal'
  readonly memberIds: string[]
}

export interface ExactSplit {
  readonly type: 'exact'
  readonly shares: Record<string, number>
}

export interface PercentSplit {
  readonly type: 'percent'
  readonly shares: Record<string, number>
}

export type Split = EqualSplit | ExactSplit | PercentSplit

// ----- Categories -----

export const CATEGORIES = ['Food', 'Travel', 'Stay', 'Activities', 'Other'] as const
export type Category = (typeof CATEGORIES)[number]

// ----- Expenses -----

export interface Expense {
  readonly id: string
  readonly description: string
  /** Amount in integer paise */
  readonly amount: number
  readonly paidBy: string
  /** Date string in YYYY-MM-DD format */
  readonly date: string
  readonly category: Category
  readonly split: Split
}

// ----- Sample Data Shape -----

export interface SampleData {
  members: Member[]
  expenses: Expense[]
}

// ----- Balance -----

export interface MemberBalance {
  readonly memberId: string
  readonly memberName: string
  /** Balance in integer paise. Positive = gets back, negative = owes */
  readonly balance: number
}

// ----- Filter -----

export type CategoryFilter = 'All' | Category
