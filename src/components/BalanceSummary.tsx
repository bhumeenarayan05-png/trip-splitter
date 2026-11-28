import type { MemberBalance } from '../types'
import { formatINR } from '../utils/money'
import styles from './BalanceSummary.module.css'

interface BalanceSummaryProps {
  readonly balances: readonly MemberBalance[]
}

export function BalanceSummary({ balances }: BalanceSummaryProps) {
  return (
    <section aria-labelledby="balances-heading" className={styles.section}>
      <h2 id="balances-heading" className={styles.heading}>
        Member Balances
      </h2>
      <ul className={styles.grid}>
        {balances.map((item) => {
          const isPositive = item.balance > 0
          const isNegative = item.balance < 0
          const statusClass = isPositive
            ? styles.positive
            : isNegative
              ? styles.negative
              : styles.settled

          const statusText = isPositive
            ? `Gets back ${formatINR(item.balance)}`
            : isNegative
              ? `Owes ${formatINR(Math.abs(item.balance))}`
              : 'Settled up'

          return (
            <li key={item.memberId} className={styles.card}>
              <span className={styles.name}>{item.memberName}</span>
              <span className={`${styles.status} ${statusClass}`}>
                {statusText}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
