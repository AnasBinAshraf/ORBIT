import { useMemo } from 'react'
import { useAuthStore } from '../store/auth.store'
import { EVERYONE_NAMES, splitMentions } from '../utils/mentions'
import type { Mention } from '../types/message'
import styles from '../styles/components/MentionText.module.css'

interface MentionTextProps {
  content: string
  mentions: Mention[]
  mentionsAll?: boolean
}

export default function MentionText({ content, mentions, mentionsAll = false }: MentionTextProps) {
  const currentUserId = useAuthStore((s) => s.user?._id)

  const segments = useMemo(() => {
    const names = mentions.map((m) => m.username)

    return splitMentions(content, mentionsAll ? [...names, ...EVERYONE_NAMES] : names)
  }, [content, mentions, mentionsAll])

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