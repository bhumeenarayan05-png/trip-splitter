import type { Expense, Split } from '../types'

function compareIdsAsc(a: string, b: string): number {
  if (a < b) return -1
  if (a > b) return 1
  return 0
}

/**
 * Splits total integer paise equally among selected members.
 * Remainder paise are distributed one at a time in ascending member ID order.
 */
export function calculateEqualSplit(
  totalPaise: number,
  memberIds: readonly string[],
): Record<string, number> {
  if (!Number.isInteger(totalPaise) || totalPaise < 0) {
    throw new Error('Total amount must be a non-negative integer in paise')
  }
  if (memberIds.length === 0) {
    throw new Error('At least one member is required for an equal split')
  }

  const sortedIds = [...memberIds].sort(compareIdsAsc)
  const count = sortedIds.length
  const baseShare = Math.floor(totalPaise / count)
  const remainder = totalPaise % count

  const result: Record<string, number> = {}
  for (let i = 0; i < sortedIds.length; i++) {
    const id = sortedIds[i]
    if (id !== undefined) {
      result[id] = baseShare + (i < remainder ? 1 : 0)
    }
  }
  return result
}

/**
 * Validates and returns exact shares in integer paise.
 */
export function calculateExactSplit(
  totalPaise: number,
  shares: Readonly<Record<string, number>>,
): Record<string, number> {
  if (!Number.isInteger(totalPaise) || totalPaise < 0) {
    throw new Error('Total amount must be a non-negative integer in paise')
  }

  let sum = 0
  const result: Record<string, number> = {}
  for (const [memberId, share] of Object.entries(shares)) {
    if (!Number.isInteger(share) || share < 0) {
      throw new Error(`Invalid exact share for member ${memberId}`)
    }
    sum += share
    result[memberId] = share
  }

  if (sum !== totalPaise) {
    throw new Error(
      `Exact shares sum (${sum}) does not equal total amount (${totalPaise})`,
    )
  }

  return result
}

/**
 * Splits total integer paise by percentages using deterministic
 * largest-remainder allocation in hundredths of a percent (basis points).
 * Equal remainders are broken by ascending member ID order.
 */
export function calculatePercentSplit(
  totalPaise: number,
  shares: Readonly<Record<string, number>>,
): Record<string, number> {
  if (!Number.isInteger(totalPaise) || totalPaise < 0) {
    throw new Error('Total amount must be a non-negative integer in paise')
  }

  const entries = Object.entries(shares)
  if (entries.length === 0) {
    throw new Error('At least one member is required for a percentage split')
  }

  let totalBasisPoints = 0
  const allocations: Array<{
    memberId: string
    floorShare: number
    remainder: number
  }> = []

  let allocatedSum = 0

  for (const [memberId, percent] of entries) {
    if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
      throw new Error(`Invalid percentage for member ${memberId}`)
    }
    const basisPoints = Math.round(percent * 100)
    totalBasisPoints += basisPoints

    const numerator = totalPaise * basisPoints
    const floorShare = Math.floor(numerator / 10_000)
    const remainder = numerator % 10_000

    allocatedSum += floorShare
    allocations.push({ memberId, floorShare, remainder })
  }

  if (totalBasisPoints !== 10_000) {
    throw new Error(
      `Percentages must total 100% (got ${totalBasisPoints / 100}%)`,
    )
  }

  const remainingPaise = totalPaise - allocatedSum

  // Sort by largest remainder descending, tie-break by ascending member ID
  const ranked = [...allocations].sort((a, b) => {
    if (b.remainder !== a.remainder) {
      return b.remainder - a.remainder
    }
    return compareIdsAsc(a.memberId, b.memberId)
  })

  const extraIds = new Set(
    ranked.slice(0, remainingPaise).map((item) => item.memberId),
  )

  const result: Record<string, number> = {}
  for (const item of allocations) {
    result[item.memberId] =
      item.floorShare + (extraIds.has(item.memberId) ? 1 : 0)
  }

  return result
}

/**
 * Computes per-member owed shares (in integer paise) for any Expense.
 */
export function calculateExpenseShares(expense: Expense): Record<string, number> {
  switch (expense.split.type) {
    case 'equal':
      return calculateEqualSplit(expense.amount, expense.split.memberIds)
    case 'exact':
      return calculateExactSplit(expense.amount, expense.split.shares)
    case 'percent':
      return calculatePercentSplit(expense.amount, expense.split.shares)
  }
}

/**
 * Returns a human-readable split summary for the expense table.
 */
export function formatSplitDescription(split: Split): string {
  switch (split.type) {
    case 'equal': {
      const count = split.memberIds.length
      return count === 1 ? 'Equally, 1 person' : `Equally, ${count} people`
    }
    case 'exact':
      return 'Exact amounts'
    case 'percent':
      return 'Percentages'
  }
}
