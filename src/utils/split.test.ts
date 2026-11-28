import { describe, it, expect } from 'vitest'
import {
  calculateEqualSplit,
  calculateExactSplit,
  calculatePercentSplit,
  formatSplitDescription,
} from './split'

describe('split utilities', () => {
  describe('calculateEqualSplit', () => {
    it('splits ₹100 equally among 3 members with remainder to earliest IDs', () => {
      const result = calculateEqualSplit(10000, ['m3', 'm1', 'm2'])
      expect(result).toEqual({
        m1: 3334,
        m2: 3333,
        m3: 3333,
      })
      const sum = Object.values(result).reduce((acc, v) => acc + v, 0)
      expect(sum).toBe(10000)
    })

    it('splits evenly when divisible', () => {
      expect(calculateEqualSplit(2400000, ['m1', 'm2', 'm3', 'm4', 'm5'])).toEqual({
        m1: 480000,
        m2: 480000,
        m3: 480000,
        m4: 480000,
        m5: 480000,
      })
    })

    it('throws when no members are selected', () => {
      expect(() => calculateEqualSplit(10000, [])).toThrow()
    })
  })

  describe('calculateExactSplit', () => {
    it('returns exact shares including zero-value shares', () => {
      const result = calculateExactSplit(10000, {
        m1: 6000,
        m2: 4000,
        m3: 0,
      })
      expect(result).toEqual({ m1: 6000, m2: 4000, m3: 0 })
    })

    it('throws when exact shares do not sum to total amount', () => {
      expect(() =>
        calculateExactSplit(10000, { m1: 5000, m2: 4000 }),
      ).toThrow()
    })
  })

  describe('calculatePercentSplit', () => {
    it('allocates ₹1499.99 (33.33 / 33.33 / 33.34%) using largest-remainder and ID tie-break', () => {
      const result = calculatePercentSplit(149999, {
        m1: 33.33,
        m2: 33.33,
        m3: 33.34,
      })
      expect(result).toEqual({
        m1: 49995,
        m2: 49995,
        m3: 50009,
      })
      const sum = Object.values(result).reduce((acc, v) => acc + v, 0)
      expect(sum).toBe(149999)
    })

    it('handles 0% shares', () => {
      expect(calculatePercentSplit(200000, { m1: 50, m2: 50, m3: 0 })).toEqual({
        m1: 100000,
        m2: 100000,
        m3: 0,
      })
    })

    it('throws when percentages do not total 100%', () => {
      expect(() =>
        calculatePercentSplit(10000, { m1: 50, m2: 40 }),
      ).toThrow()
    })
  })

  describe('formatSplitDescription', () => {
    it('formats each split type label', () => {
      expect(
        formatSplitDescription({ type: 'equal', memberIds: ['m1', 'm2', 'm3', 'm4'] }),
      ).toBe('Equally, 4 people')
      expect(
        formatSplitDescription({ type: 'equal', memberIds: ['m1'] }),
      ).toBe('Equally, 1 person')
      expect(
        formatSplitDescription({ type: 'exact', shares: { m1: 100 } }),
      ).toBe('Exact amounts')
      expect(
        formatSplitDescription({ type: 'percent', shares: { m1: 100 } }),
      ).toBe('Percentages')
    })
  })
})
