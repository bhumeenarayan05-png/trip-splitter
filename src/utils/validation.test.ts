import { describe, it, expect } from 'vitest'
import {
  validateAmount,
  validateCategory,
  validateDate,
  validateDescription,
  validateEqualSplit,
  validateExactSplit,
  validatePaidBy,
  validatePercentSplit,
} from './validation'
import type { Member } from '../types'

const members: Member[] = [
  { id: 'm1', name: 'Aarav' },
  { id: 'm2', name: 'Diya' },
]

describe('validation utilities', () => {
  it('validates description (required and max 60 chars)', () => {
    expect(validateDescription('')).toBeTruthy()
    expect(validateDescription('   ')).toBeTruthy()
    expect(validateDescription('a'.repeat(61))).toBeTruthy()
    expect(validateDescription('a'.repeat(60))).toBeUndefined()
  })

  it('validates amount (required, >0, <=10,00,000, max 2 decimals, exact negative message)', () => {
    expect(validateAmount('')).toBeTruthy()
    expect(validateAmount('-10')).toBe('Amount must be more than ₹0')
    expect(validateAmount('0')).toBe('Amount must be more than ₹0')
    expect(validateAmount('1000000.01')).toBeTruthy()
    expect(validateAmount('12.345')).toBeTruthy()
    expect(validateAmount('1000000')).toBeUndefined()
    expect(validateAmount('1250.50')).toBeUndefined()
  })

  it('validates payer', () => {
    expect(validatePaidBy('', members)).toBeTruthy()
    expect(validatePaidBy('m999', members)).toBeTruthy()
    expect(validatePaidBy('m1', members)).toBeUndefined()
  })

  it('validates date (required, valid calendar date, not in future)', () => {
    const today = '2026-03-20'
    expect(validateDate('', today)).toBeTruthy()
    expect(validateDate('2026-02-30', today)).toBeTruthy()
    expect(validateDate('2026-03-21', today)).toBeTruthy()
    expect(validateDate('2026-03-20', today)).toBeUndefined()
    expect(validateDate('2026-03-15', today)).toBeUndefined()
  })

  it('validates category', () => {
    expect(validateCategory('')).toBeTruthy()
    expect(validateCategory('Shopping')).toBeTruthy()
    expect(validateCategory('Food')).toBeUndefined()
  })

  it('validates equal split', () => {
    expect(validateEqualSplit([])).toBeTruthy()
    expect(validateEqualSplit(['m1'])).toBeUndefined()
  })

  it('validates exact split', () => {
    expect(
      validateExactSplit(10000, { m1: '50', m2: '40' }, ['m1', 'm2']).totalError,
    ).toBeTruthy()
    expect(
      validateExactSplit(10000, { m1: '-5', m2: '105' }, ['m1', 'm2']).fieldErrors,
    ).toHaveProperty('m1')
    const valid = validateExactSplit(10000, { m1: '60', m2: '40' }, ['m1', 'm2'])
    expect(valid.totalError).toBeUndefined()
    expect(valid.fieldErrors).toEqual({})
  })

  it('validates percentage split', () => {
    expect(
      validatePercentSplit({ m1: '50', m2: '40' }, ['m1', 'm2']).totalError,
    ).toBeTruthy()
    expect(
      validatePercentSplit({ m1: '101', m2: '0' }, ['m1', 'm2']).fieldErrors,
    ).toHaveProperty('m1')
    expect(
      validatePercentSplit({ m1: '33.333', m2: '66.667' }, ['m1', 'm2'])
        .fieldErrors,
    ).toHaveProperty('m1')
    const valid = validatePercentSplit({ m1: '33.33', m2: '66.67' }, ['m1', 'm2'])
    expect(valid.totalError).toBeUndefined()
    expect(valid.fieldErrors).toEqual({})
  })
})
