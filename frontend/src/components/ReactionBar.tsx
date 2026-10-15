import { useState } from 'react'
import type { KeyboardEvent } from 'react'
import { useAuthStore } from '../store/auth.store'
import { useMessageStore } from '../store/message.store'
import { REACTION_EMOJIS } from '../utils/emojis'
import { getApiError } from '../utils/getApiError'
import type { Message, MessageScope } from '../types/message'
import styles from '../styles/components/ReactionBar.module.css'

interface ReactionBarProps {
  message: Message
  scope: MessageScope
  onError: (message: string) => void
}

export default function ReactionBar({ message, scope, onError }: ReactionBarProps) {
  const toggleReaction = useMessageStore((s) => s.toggleReaction)
  const userId = useAuthStore((s) => s.user?._id)

  const [isPickerOpen, setIsPickerOpen] = useState(false)

  async function handleToggle(emoji: string) {
    setIsPickerOpen(false)

    try {
      await toggleReaction(scope, message._id, emoji)
    } catch (err) {
      onError(getApiError(err).message)
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') setIsPickerOpen(false)
  }

  return (
    <div className={styles.bar} onKeyDown={handleKeyDown}>
      {message.reactions.map(({ emoji, users }) => {
        const reacted = userId ? users.includes(userId) : false

        return (
          <button
            key={emoji}
            type="button"
            className={reacted ? styles.chipActive : styles.chip}
            onClick={() => handleToggle(emoji)}
            aria-pressed={reacted}
            aria-label={`${emoji} ${users.length}`}
          >
            <span>{emoji}</span>
            <span className={styles.count}>{users.length}</span>
          </button>
        )
      })}

      <div className={styles.pickerWrap}>
        <button
          type="button"
          className={styles.addButton}
          onClick={() => setIsPickerOpen((open) => !open)}
          aria-label="Add reaction"
          aria-expanded={isPickerOpen}
        >
          +
        </button>

        {isPickerOpen && (
          <div className={styles.picker} role="group" aria-label="Choose a reaction">
            {REACTION_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                className={styles.pickerItem}
                onClick={() => handleToggle(emoji)}
                aria-label={`React with ${emoji}`}
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}