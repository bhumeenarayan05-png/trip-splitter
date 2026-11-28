import { CATEGORIES, type CategoryFilter as CategoryFilterValue } from '../types'
import { formatINR } from '../utils/money'
import styles from './CategoryFilter.module.css'

const FILTER_OPTIONS: readonly CategoryFilterValue[] = ['All', ...CATEGORIES]

interface CategoryFilterProps {
  readonly selected: CategoryFilterValue
  readonly onChange: (category: CategoryFilterValue) => void
  readonly totalPaise: number
  readonly visibleCount: number
}

export function CategoryFilter({
  selected,
  onChange,
  totalPaise,
  visibleCount,
}: CategoryFilterProps) {
  return (
    <div className={styles.bar}>
      <div className={styles.filterGroup}>
        <label htmlFor="category-filter" className={styles.label}>
          Filter by category
        </label>
        <select
          id="category-filter"
          className={styles.select}
          value={selected}
          onChange={(e) => onChange(e.target.value as CategoryFilterValue)}
        >
          {FILTER_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>
      <div className={styles.summary}>
        <span className={styles.count}>
          {visibleCount} {visibleCount === 1 ? 'expense' : 'expenses'}
        </span>
        <span className={styles.total}>
          Total: <strong>{formatINR(totalPaise)}</strong>
        </span>
      </div>
    </div>
  )
}
