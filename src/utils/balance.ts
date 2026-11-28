import type { Expense, Member, MemberBalance } from '../types'
import { calculateExpenseShares } from './split'

/**
 * Computes each member's net balance in integer paise:
 * Balance = Total amount paid - Total amount owed through shares.
 * Positive => gets back, Negative => owes, Zero => settled up.
 */
export function calculateMemberBalances(
  members: readonly Member[],
  expenses: readonly Expense[],
): MemberBalance[] {
  const paidByMember: Record<string, number> = {}
  const owedByMember: Record<string, number> = {}

  for (const member of members) {
    paidByMember[member.id] = 0
    owedByMember[member.id] = 0
  }

  for (const expense of expenses) {
    if (paidByMember[expense.paidBy] !== undefined) {
      paidByMember[expense.paidBy] =
        (paidByMember[expense.paidBy] ?? 0) + expense.amount
    }

    const shares = calculateExpenseShares(expense)
    for (const [memberId, share] of Object.entries(shares)) {
      if (owedByMember[memberId] !== undefined) {
        owedByMember[memberId] = (owedByMember[memberId] ?? 0) + share
      }
    }
  }

  return members.map((member) => {
    const paid = paidByMember[member.id] ?? 0
    const owed = owedByMember[member.id] ?? 0
    return {
      memberId: member.id,
      memberName: member.name,
      balance: paid - owed,
    }
  })
}
