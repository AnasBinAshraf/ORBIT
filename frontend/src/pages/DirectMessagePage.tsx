import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import DirectMessageChat from '../components/DirectMessageChat'
import { useConversationStore } from '../store/conversation.store'
import NotFound from './NotFound'
import styles from '../styles/DirectMessagePage.module.css'

export default function DirectMessagePage() {
  const { conversationId } = useParams<{ conversationId: string }>()

  const hasConversations = useConversationStore((s) => s.conversations.length > 0)
  const fetchConversations = useConversationStore((s) => s.fetchConversations)

  // After a hard refresh the list is empty, so load it to get the other person's name.
  useEffect(() => {
    if (!hasConversations) fetchConversations()
  }, [hasConversations, fetchConversations])

  if (!conversationId) return <NotFound />

  return (
    <main className={styles.page}>
      <DirectMessageChat conversationId={conversationId} />
    </main>
  )
}