import { describe, it, expect, beforeEach } from 'vitest'
import { loadExpenses, saveExpenses, STORAGE_KEY } from './storage'
import sampleData from '../data/sample-data.json'
import type { SampleData } from '../types'

describe('storage service', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('initializes with official sample data when localStorage is empty', () => {
    const loaded = loadExpenses()
    expect(loaded.members).toHaveLength(5)
    expect(loaded.expenses).toHaveLength(6)
    expect(loaded.expenses[0]?.description).toBe('Villa booking')
  })

  it('restores valid saved data from localStorage', () => {
    const custom: SampleData = {
      members: [...(sampleData as SampleData).members],
      expenses: [],
    }
    saveExpenses(custom)
    const loaded = loadExpenses()
    expect(loaded.expenses).toHaveLength(0)
    expect(loaded.members).toHaveLength(5)
  })

  it('falls back to sample data when stored JSON is malformed', () => {
    localStorage.setItem(STORAGE_KEY, '{not valid json')
    const loaded = loadExpenses()
    expect(loaded.expenses).toHaveLength(6)
  })

  it('falls back to sample data when stored data fails schema validation', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ members: [], expenses: [{ id: 'bad' }] }),
    )
    const loaded = loadExpenses()
    expect(loaded.members).toHaveLength(5)
    expect(loaded.expenses).toHaveLength(6)
  })
})
