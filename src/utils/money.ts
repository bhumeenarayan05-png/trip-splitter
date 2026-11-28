export const MAX_AMOUNT_RUPEES = 1_000_000
export const MAX_AMOUNT_PAISE = MAX_AMOUNT_RUPEES * 100

export type ParseMoneyResult =
  | { readonly ok: true; readonly paise: number }
  | {
      readonly ok: false
      readonly reason: 'empty' | 'invalid' | 'too_many_decimals'
    }

const MONEY_PATTERN = /^(-)?(\d+)(?:\.(\d+))?$/

/**
 * Parses a rupee string (e.g. "1250.50") into integer paise without
 * floating-point arithmetic. Supports negative numbers so callers can
 * distinguish negative values from malformed input.
 */
export function parseRupeesToPaiseDetailed(raw: string): ParseMoneyResult {
  const trimmed = raw.trim()
  if (trimmed === '') {
    return { ok: false, reason: 'empty' }
  }

  const match = MONEY_PATTERN.exec(trimmed)
  if (!match) {
    return { ok: false, reason: 'invalid' }
  }

  const sign = match[1] === '-' ? -1 : 1
  const wholePart = match[2] ?? '0'
  const fracPart = match[3] ?? ''

  if (fracPart.length > 2) {
    return { ok: false, reason: 'too_many_decimals' }
  }

  const wholePaise = Number(wholePart) * 100
  const fracPaise = Number(fracPart.padEnd(2, '0'))
  const totalPaise = sign * (wholePaise + fracPaise)

  if (!Number.isSafeInteger(totalPaise)) {
    return { ok: false, reason: 'invalid' }
  }

  return { ok: true, paise: totalPaise }
}

/**
 * Convenience parser returning integer paise or null when invalid.
 */
export function parseRupeesToPaise(raw: string): number | null {
  const result = parseRupeesToPaiseDetailed(raw)
  return result.ok ? result.paise : null
}

/**
 * Formats integer paise to a plain rupee decimal string (e.g. "1250.50").
 */
export function formatPaiseToRupees(paise: number): string {
  const sign = paise < 0 ? '-' : ''
  const abs = Math.abs(Math.trunc(paise))
  const whole = Math.floor(abs / 100)
  const frac = String(abs % 100).padStart(2, '0')
  return `${sign}${whole}.${frac}`
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/**
 * Formats integer paise using Indian currency grouping (e.g. "₹1,00,000.00").
 */
export function formatINR(paise: number): string {
  const normalized = paise === 0 ? 0 : paise
  return inrFormatter.format(normalized / 100)
}
