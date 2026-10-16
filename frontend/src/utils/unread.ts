// Must match UNREAD_CAP in backend/src/services/unread.service.js.
export const UNREAD_CAP = 50

// The server stops counting one past the cap, so anything above it means "more than 50".
export function formatUnread(count: number) {
  return count > UNREAD_CAP ? `${UNREAD_CAP}+` : String(count)
}