import { useState } from 'react'
import type { Member, MemberBalance } from '../types'
import type { Settlement } from '../utils/balance'
import { formatINR } from '../utils/money'
import { AddMemberForm } from './AddMemberForm'
import styles from './BalanceSummary.module.css'

interface BalanceSummaryProps {
  readonly members: readonly Member[]
  readonly balances: readonly MemberBalance[]
  readonly settlements: readonly Settlement[]
  readonly onAddMember: (member: Member) => void
}

export function BalanceSummary({
  members,
  balances,
  settlements,
  onAddMember,
}: BalanceSummaryProps) {
  const [selectedMemberId, setSelectedMemberId] = useState<string>('')

  const selectedBalance = balances.find(
    (b) => b.memberId === selectedMemberId,
  )

  const handleCardClick = (memberId: string) => {
    setSelectedMemberId((prev) => (prev === memberId ? '' : memberId))
  }

  const incomingSettlements = selectedBalance
    ? settlements.filter((s) => s.toId === selectedBalance.memberId)
    : []

  const outgoingSettlements = selectedBalance
    ? settlements.filter((s) => s.fromId === selectedBalance.memberId)
    : []

  return (
    <section aria-labelledby="balances-heading" className={styles.section}>
      <div className={styles.header}>
        <h2 id="balances-heading" className={styles.heading}>
          Member Balances
        </h2>
        <div className={styles.controls}>
          <div className={styles.selectorGroup}>
            <label htmlFor="select-your-name" className={styles.selectorLabel}>
              Select your name:
            </label>
            <select
              id="select-your-name"
              className={styles.selector}
              value={selectedMemberId}
              onChange={(e) => setSelectedMemberId(e.target.value)}
            >
              <option value="">Choose a member</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <AddMemberForm members={members} onAddMember={onAddMember} />
        </div>
      </div>

      <ul className={styles.grid}>
        {balances.map((item) => {
          const isPositive = item.balance > 0
          const isNegative = item.balance < 0
          const isSelected = item.memberId === selectedMemberId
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
            <li key={item.memberId} className={styles.cardItem}>
              <button
                type="button"
                className={
                  isSelected ? `${styles.card} ${styles.cardSelected}` : styles.card
                }
                onClick={() => handleCardClick(item.memberId)}
                aria-pressed={isSelected}
              >
                <span className={styles.name}>{item.memberName}</span>
                <span className={`${styles.status} ${statusClass}`}>
                  {statusText}
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      {selectedBalance && (
        <div
          className={styles.settlementPanel}
          role="region"
          aria-label={`Settlement summary for ${selectedBalance.memberName}`}
        >
          <div className={styles.settlementHeader}>
            <h3 className={styles.settlementTitle}>
              {selectedBalance.balance > 0
                ? `Who should pay ${selectedBalance.memberName}`
                : selectedBalance.balance < 0
                  ? `Who ${selectedBalance.memberName} should pay`
                  : `${selectedBalance.memberName} is settled up`}
            </h3>
            <button
              type="button"
              className={styles.clearSelection}
              onClick={() => setSelectedMemberId('')}
            >
              Close
            </button>
          </div>

          {selectedBalance.balance > 0 && (
            <ul className={styles.settlementList}>
              {incomingSettlements.map((s) => (
                <li key={`${s.fromId}-${s.toId}`} className={styles.settlementRow}>
                  <span>
                    <strong>{s.fromName}</strong> should pay {s.toName}
                  </span>
                  <span className={styles.settlementAmountPositive}>
                    {formatINR(s.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {selectedBalance.balance < 0 && (
            <ul className={styles.settlementList}>
              {outgoingSettlements.map((s) => (
                <li key={`${s.fromId}-${s.toId}`} className={styles.settlementRow}>
                  <span>
                    Pay <strong>{s.toName}</strong>
                  </span>
                  <span className={styles.settlementAmountNegative}>
                    {formatINR(s.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {selectedBalance.balance === 0 && (
            <p className={styles.settledNote}>
              No payments to send or receive.
            </p>
          )}
        </div>
      )}
    </section>
  )
}
