import axios from 'axios'

export interface ApiErrorInfo {
  message: string
  fieldErrors: Record<string, string>
}

export function getApiError(error: unknown): ApiErrorInfo {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return { message: 'Cannot reach the server. Please try again.', fieldErrors: {} }
    }

    const data = error.response.data as {
      message?: string
      errors?: Record<string, string[]>
    }

    const fieldErrors: Record<string, string> = {}
    for (const [field, messages] of Object.entries(data.errors ?? {})) {
      if (messages[0]) fieldErrors[field] = messages[0]
    }

    return { message: data.message ?? 'Something went wrong', fieldErrors }
  }

  return { message: 'Something went wrong', fieldErrors: {} }
}