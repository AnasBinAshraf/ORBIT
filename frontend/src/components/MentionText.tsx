import { useMemo } from 'react'
import { useAuthStore } from '../store/auth.store'
import { splitMentions } from '../utils/mentions'
import type { Mention } from '../types/message'
import styles from '../styles/components/MentionText.module.css'

interface MentionTextProps {
  content: string
  mentions: Mention[]
}

export default function MentionText({ content, mentions }: MentionTextProps) {
  const currentUserId = useAuthStore((s) => s.user?._id)

  const segments = useMemo(
    () => splitMentions(content, mentions.map((m) => m.username)),
    [content, mentions],
  )

  return (
    <>
      {segments.map((segment, index) => {
        if (!segment.username) return segment.text

        const isMe = mentions.some(
          (m) => m.username === segment.username && m.userId === currentUserId,
        )

        return (
          <span key={index} className={isMe ? styles.self : styles.mention}>
            {segment.text}
          </span>
        )
      })}
    </>
  )
}