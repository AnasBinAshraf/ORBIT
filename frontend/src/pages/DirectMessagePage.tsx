import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import DirectMessageChat from '../components/DirectMessageChat'
import MessageRequestNotice from '../components/MessageRequestNotice'
import { useConversationStore } from '../store/conversation.store'
import NotFound from './NotFound'
import styles from '../styles/DirectMessagePage.module.css'

export default function DirectMessagePage() {
  const { conversationId } = useParams<{ conversationId: string }>()

  const conversation = useConversationStore((s) =>
    s.conversations.find((c) => c._id === conversationId),
  )
  const hasConversations = useConversationStore((s) => s.conversations.length > 0)
  const fetchConversations = useConversationStore((s) => s.fetchConversations)
  const [fetched, setFetched] = useState(false)

  useEffect(() => {
    if (!hasConversations) fetchConversations().then(() => setFetched(true))
  }, [hasConversations, fetchConversations])

  if (!conversationId) return <NotFound />
  if (!hasConversations && !fetched) return null
  if (!conversation) return <Navigate to="/dashboard" replace />

  return (
    <main className={styles.page}>
      {conversation.status === 'pending' ? (
        <MessageRequestNotice conversation={conversation} />
      ) : (
        <DirectMessageChat conversationId={conversationId} />
      )}
    </main>
  )
}