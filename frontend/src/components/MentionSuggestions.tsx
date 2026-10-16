import type { CommunityMember } from '../types/community'
import styles from '../styles/components/MentionSuggestions.module.css'

interface MentionSuggestionsProps {
  members: CommunityMember[]
  activeIndex: number
  onPick: (member: CommunityMember) => void
  onHover: (index: number) => void
}

export default function MentionSuggestions({
  members,
  activeIndex,
  onPick,
  onHover,
}: MentionSuggestionsProps) {
  if (members.length === 0) return null

  return (
    <div className={styles.anchor}>
      <ul className={styles.list} role="listbox" aria-label="Mention a member">
        {members.map((member, index) => (
          <li
            key={member.userId}
            role="option"
            aria-selected={index === activeIndex}
            className={index === activeIndex ? styles.optionActive : styles.option}
            // mousedown (not click) so the textarea keeps focus.
            onMouseDown={(event) => {
              event.preventDefault()
              onPick(member)
            }}
            onMouseEnter={() => onHover(index)}
          >
            <span className={styles.name}>{member.displayName || member.username}</span>
            <span className={styles.username}>@{member.username}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}