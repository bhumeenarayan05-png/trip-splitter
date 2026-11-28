import { describe, it, expect } from 'vitest'
import {
  formatINR,
  formatPaiseToRupees,
  MAX_AMOUNT_PAISE,
  parseRupeesToPaise,
  parseRupeesToPaiseDetailed,
} from './money'

describe('money utilities', () => {
  describe('parseRupeesToPaise', () => {
    it('converts whole and decimal rupees to integer paise', () => {
      expect(parseRupeesToPaise('100')).toBe(10000)
      expect(parseRupeesToPaise('1250.50')).toBe(125050)
      expect(parseRupeesToPaise('1499.99')).toBe(149999)
      expect(parseRupeesToPaise('0.01')).toBe(1)
      expect(parseRupeesToPaise('12.5')).toBe(1250)
      expect(parseRupeesToPaise('  42.75  ')).toBe(4275)
    })

    it('rejects empty, non-numeric, and >2 decimal inputs', () => {
      expect(parseRupeesToPaise('')).toBeNull()
      expect(parseRupeesToPaise('   ')).toBeNull()
      expect(parseRupeesToPaise('abc')).toBeNull()
      expect(parseRupeesToPaise('12.345')).toBeNull()
      expect(parseRupeesToPaise('1,000')).toBeNull()
    })

    it('distinguishes too_many_decimals in detailed parser', () => {
      expect(parseRupeesToPaiseDetailed('10.123')).toEqual({
        ok: false,
        reason: 'too_many_decimals',
      })
      expect(parseRupeesToPaiseDetailed('-50')).toEqual({
        ok: true,
        paise: -5000,
      })
    })
  })

  describe('formatPaiseToRupees', () => {
    it('formats integer paise to 2-decimal rupee string', () => {
      expect(formatPaiseToRupees(125050)).toBe('1250.50')
      expect(formatPaiseToRupees(10000)).toBe('100.00')
      expect(formatPaiseToRupees(5)).toBe('0.05')
      expect(formatPaiseToRupees(0)).toBe('0.00')
    })
  })

  describe('formatINR', () => {
    it('formats amounts using Indian currency grouping', () => {
      expect(formatINR(100000)).toBe('₹1,000.00')
      expect(formatINR(1000000)).toBe('₹10,000.00')
      expect(formatINR(10000000)).toBe('₹1,00,000.00')
      expect(formatINR(MAX_AMOUNT_PAISE)).toBe('₹10,00,000.00')
      expect(formatINR(0)).toBe('₹0.00')
    })
  })
})
