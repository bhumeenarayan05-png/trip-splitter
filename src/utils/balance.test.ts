import { describe, it, expect } from 'vitest'
import { calculateMemberBalances, calculateSettlements } from './balance'
import sampleData from '../data/sample-data.json'
import type { Expense, Member, SampleData } from '../types'

const typedSample = sampleData as SampleData

const members: Member[] = [
  { id: 'm1', name: 'Aarav' },
  { id: 'm2', name: 'Diya' },
  { id: 'm3', name: 'Kabir' },
]

describe('calculateMemberBalances', () => {
  it('computes positive, negative, and settled-up balances that sum to zero', () => {
    const expenses: Expense[] = [
      {
        id: 'e1',
        description: 'Dinner',
        amount: 30000,
        paidBy: 'm1',
        date: '2026-03-12',
        category: 'Food',
        split: { type: 'equal', memberIds: ['m1', 'm2', 'm3'] },
      },
      {
        id: 'e2',
        description: 'Snacks',
        amount: 10000,
        paidBy: 'm2',
        date: '2026-03-12',
        category: 'Food',
        split: { type: 'exact', shares: { m2: 10000 } },
      },
    ]

    const balances = calculateMemberBalances(members, expenses)
    expect(balances).toEqual([
      { memberId: 'm1', memberName: 'Aarav', balance: 20000 },
      { memberId: 'm2', memberName: 'Diya', balance: -10000 },
      { memberId: 'm3', memberName: 'Kabir', balance: -10000 },
    ])

    const sum = balances.reduce((acc, b) => acc + b.balance, 0)
    expect(sum).toBe(0)
  })

  it('handles payer excluded from the split and non-participating members', () => {
    const expenses: Expense[] = [
      {
        id: 'e1',
        description: 'Cab for Diya',
        amount: 50000,
        paidBy: 'm1',
        date: '2026-03-12',
        category: 'Travel',
        split: { type: 'equal', memberIds: ['m2'] },
      },
    ]

    const balances = calculateMemberBalances(members, expenses)
    expect(balances).toEqual([
      { memberId: 'm1', memberName: 'Aarav', balance: 50000 },
      { memberId: 'm2', memberName: 'Diya', balance: -50000 },
      { memberId: 'm3', memberName: 'Kabir', balance: 0 },
    ])
  })

  it('computes exact balances for the official sample data and sums to zero', () => {
    const balances = calculateMemberBalances(
      typedSample.members,
      typedSample.expenses,
    )
    expect(balances).toEqual([
      { memberId: 'm1', memberName: 'Aarav', balance: 1855420 },
      { memberId: 'm2', memberName: 'Diya', balance: -369578 },
      { memberId: 'm3', memberName: 'Kabir', balance: 55408 },
      { memberId: 'm4', memberName: 'Meera', balance: -811250 },
      { memberId: 'm5', memberName: 'Rohan', balance: -730000 },
    ])

    const sum = balances.reduce((acc, b) => acc + b.balance, 0)
    expect(sum).toBe(0)
  })

  it('computes settlements that reconcile every member balance to zero', () => {
    const balances = calculateMemberBalances(
      typedSample.members,
      typedSample.expenses,
    )
    const settlements = calculateSettlements(balances)
    expect(settlements.length).toBeGreaterThan(0)

    const netAfterSettlement: Record<string, number> = {}
    for (const b of balances) {
      netAfterSettlement[b.memberId] = b.balance
    }
    for (const s of settlements) {
      netAfterSettlement[s.fromId] = (netAfterSettlement[s.fromId] ?? 0) + s.amount
      netAfterSettlement[s.toId] = (netAfterSettlement[s.toId] ?? 0) - s.amount
    }

    for (const value of Object.values(netAfterSettlement)) {
      expect(value).toBe(0)
    }
  })
})
