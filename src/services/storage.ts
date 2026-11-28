import { CATEGORIES, type SampleData, type Split } from '../types'
import sampleDataJson from '../data/sample-data.json'

export const STORAGE_KEY = 'trip-splitter-data'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isValidSplit(value: unknown): value is Split {
  if (!isRecord(value)) return false
  if (value.type === 'equal') {
    return (
      Array.isArray(value.memberIds) &&
      value.memberIds.length > 0 &&
      value.memberIds.every((id) => typeof id === 'string')
    )
  }
  if (value.type === 'exact' || value.type === 'percent') {
    if (!isRecord(value.shares)) return false
    return Object.values(value.shares).every(
      (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0,
    )
  }
  return false
}

/**
 * Runtime check that loaded data satisfies the expected SampleData structure.
 */
export function isValidStorageData(data: unknown): data is SampleData {
  if (!isRecord(data)) return false
  if (!Array.isArray(data.members) || !Array.isArray(data.expenses)) {
    return false
  }
  if (data.members.length === 0) return false

  for (const m of data.members) {
    if (!isRecord(m)) return false
    if (typeof m.id !== 'string' || typeof m.name !== 'string') return false
  }

  for (const e of data.expenses) {
    if (!isRecord(e)) return false
    if (
      typeof e.id !== 'string' ||
      typeof e.description !== 'string' ||
      typeof e.amount !== 'number' ||
      !Number.isInteger(e.amount) ||
      e.amount <= 0 ||
      typeof e.paidBy !== 'string' ||
      typeof e.date !== 'string' ||
      typeof e.category !== 'string' ||
      !(CATEGORIES as readonly string[]).includes(e.category) ||
      !isValidSplit(e.split)
    ) {
      return false
    }
  }

  return true
}

function getSampleDataClone(): SampleData {
  return {
    members: sampleDataJson.members.map((m) => ({ ...m })),
    expenses: (sampleDataJson as SampleData).expenses.map((e) => ({
      ...e,
      split:
        e.split.type === 'equal'
          ? { type: 'equal', memberIds: [...e.split.memberIds] }
          : { type: e.split.type, shares: { ...e.split.shares } },
    })),
  }
}

/**
 * Load expenses from localStorage, falling back to sample data
 * if no saved data exists, JSON is malformed, or structure is invalid.
 */
export function loadExpenses(): SampleData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === null) {
      return getSampleDataClone()
    }
    const parsed: unknown = JSON.parse(raw)
    if (isValidStorageData(parsed)) {
      return parsed
    }
    return getSampleDataClone()
  } catch {
    return getSampleDataClone()
  }
}

/**
 * Persist current expenses state to localStorage.
 */
export function saveExpenses(data: SampleData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // localStorage quota exceeded or unavailable in restricted contexts
  }
}
