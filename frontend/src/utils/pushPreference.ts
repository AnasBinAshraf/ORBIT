const PROMPT_DISMISSED_KEY = 'orbit-push-prompt-dismissed'

const disabledKey = (userId: string) => `orbit-push-disabled:${userId}`

function readFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1'
  } catch {
    return false // storage unavailable: behave as if the flag was never set
  }
}

function writeFlag(key: string, value: boolean) {
  try {
    if (value) localStorage.setItem(key, '1')
    else localStorage.removeItem(key)
  } catch {
    // storage unavailable: the preference just won't persist
  }
}

// "Off" in Settings is a per-device, per-user choice. The login sync checks it
// so it doesn't switch push back on for someone who turned it off.
export const isPushDisabledFor = (userId: string) => readFlag(disabledKey(userId))
export const setPushDisabledFor = (userId: string, disabled: boolean) =>
  writeFlag(disabledKey(userId), disabled)

export const isPromptDismissed = () => readFlag(PROMPT_DISMISSED_KEY)
export const dismissPrompt = () => writeFlag(PROMPT_DISMISSED_KEY, true)