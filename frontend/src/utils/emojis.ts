// Must match ALLOWED_REACTIONS in backend/src/models/Message.js.
export const REACTION_EMOJIS = [
  '👍', '👎', '❤️', '😂', '😮', '😢',
  '🔥', '🎉', '👀', '🙏', '💯', '🚀',
] as const

// Offered in the message composer. Message text is free-form, so no server whitelist applies.
export const EMOJI_GROUPS = [
  {
    label: 'Smileys',
    emojis: ['😀', '😄', '😁', '😅', '😂', '🙂', '😉', '😊', '😍', '😘', '😎', '🤔', '😴', '😭', '😡', '🥳'],
  },
  {
    label: 'Gestures',
    emojis: ['👍', '👎', '👏', '🙌', '🙏', '👋', '🤝', '💪', '👀', '🤞', '✌️', '🫡'],
  },
  {
    label: 'Objects',
    emojis: ['❤️', '🔥', '🎉', '💯', '🚀', '⭐', '💡', '✅', '❌', '⚡', '💻', '📌'],
  },
] as const
