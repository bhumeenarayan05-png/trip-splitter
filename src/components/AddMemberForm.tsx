import { useState, type FormEvent } from 'react'
import type { Member } from '../types'
import styles from './AddMemberForm.module.css'

interface AddMemberFormProps {
  readonly members: readonly Member[]
  readonly onAddMember: (member: Member) => void
}

function generateNextMemberId(members: readonly Member[]): string {
  let maxNum = 0
  for (const m of members) {
    const match = /^m(\d+)$/.exec(m.id)
    if (match) {
      const n = Number(match[1])
      if (n > maxNum) maxNum = n
    }
  }
  return `m${maxNum + 1}`
}

export function AddMemberForm({ members, onAddMember }: AddMemberFormProps) {
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = name.trim()

    if (trimmed === '') {
      setError('Member name is required')
      return
    }
    if (trimmed.length > 30) {
      setError('Member name must be 30 characters or fewer')
      return
    }
    const duplicate = members.some(
      (m) => m.name.toLowerCase() === trimmed.toLowerCase(),
    )
    if (duplicate) {
      setError('A member with this name already exists')
      return
    }

    onAddMember({
      id: generateNextMemberId(members),
      name: trimmed,
    })
    setName('')
    setError(null)
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.row}>
        <label htmlFor="new-member-name" className="sr-only">
          New member name
        </label>
        <input
          id="new-member-name"
          type="text"
          className={styles.input}
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            if (error) setError(null)
          }}
          placeholder="Add new member..."
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'new-member-error' : undefined}
        />
        <button type="submit" className={styles.button}>
          Add Member
        </button>
      </div>
      {error && (
        <p id="new-member-error" className={styles.error} role="alert">
          {error}
        </p>
      )}
    </form>
  )
}
