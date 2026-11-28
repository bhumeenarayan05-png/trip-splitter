import type { Expense, Member, MemberBalance } from '../types'
import { calculateExpenseShares } from './split'

export interface Settlement {
  readonly fromId: string
  readonly fromName: string
  readonly toId: string
  readonly toName: string
  /** Transfer amount in integer paise */
  readonly amount: number
}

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

/**
 * Computes deterministic payment settlements (who pays whom and how much)
 * from member balances using greedy largest-debtor to largest-creditor matching.
 */
export function calculateSettlements(
  balances: readonly MemberBalance[],
): Settlement[] {
  const creditors = balances
    .filter((b) => b.balance > 0)
    .map((b) => ({ id: b.memberId, name: b.memberName, remaining: b.balance }))
    .sort((a, b) =>
      b.remaining !== a.remaining
        ? b.remaining - a.remaining
        : a.id.localeCompare(b.id),
    )

  const debtors = balances
    .filter((b) => b.balance < 0)
    .map((b) => ({ id: b.memberId, name: b.memberName, remaining: -b.balance }))
    .sort((a, b) =>
      b.remaining !== a.remaining
        ? b.remaining - a.remaining
        : a.id.localeCompare(b.id),
    )

  const settlements: Settlement[] = []
  let i = 0
  let j = 0

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i]
    const creditor = creditors[j]
    if (!debtor || !creditor) break

    const amount = Math.min(debtor.remaining, creditor.remaining)
    if (amount > 0) {
      settlements.push({
        fromId: debtor.id,
        fromName: debtor.name,
        toId: creditor.id,
        toName: creditor.name,
        amount,
      })
    }

    debtor.remaining -= amount
    creditor.remaining -= amount

    if (debtor.remaining === 0) i++
    if (creditor.remaining === 0) j++
  }

  return settlements
}
