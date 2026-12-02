import { api } from './api'
import { isPushSupported, urlBase64ToUint8Array } from '../utils/pwa'

// serviceWorker.ready never resolves when no worker is registered (e.g. dev mode),
// so check for a registration first instead of hanging forever.
export class PushUnavailableError extends Error {
  constructor() {
    super('Push notifications are not available on this device.')
    this.name = 'PushUnavailableError'
  }
}
async function getRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (!isPushSupported()) return null
  if (!(await navigator.serviceWorker.getRegistration())) return null

  return navigator.serviceWorker.ready
}

async function fetchPublicKey(): Promise<string> {
  const { data } = await api.get<{ publicKey: string }>('/push/public-key')
  return data.publicKey
}

export async function getCurrentSubscription(): Promise<PushSubscription | null> {
  const registration = await getRegistration()
  return registration ? registration.pushManager.getSubscription() : null
}

// Safe to call repeatedly: the server upserts by endpoint, so calling this while
// logged in as a different user moves the device over to that user.
export async function subscribeToPush(): Promise<void> {
  const registration = await getRegistration()
  if (!registration) throw new PushUnavailableError()

  const existing = await registration.pushManager.getSubscription()
  const subscription =
    existing ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(await fetchPublicKey()),
    }))

  const { endpoint, keys } = subscription.toJSON()

  try {
    await api.post('/push/subscribe', { endpoint, keys })
  } catch (error) {
    // Don't leave a browser subscription that the server knows nothing about.
    if (!existing) await subscription.unsubscribe().catch(() => {})
    throw error
  }
}

// authToken is only for logout, where the store is cleared before this request goes out.
export async function unsubscribeFromPush(authToken?: string): Promise<void> {
  const subscription = await getCurrentSubscription()
  if (!subscription) return

  try {
    await api.post(
      '/push/unsubscribe',
      { endpoint: subscription.endpoint },
      authToken ? { headers: { Authorization: `Bearer ${authToken}` } } : undefined,
    )
  } catch {
    // Offline or token expired. The local unsubscribe below still stops delivery:
    // the push service answers 410 next time and sendPushToUser deletes the row.
  }

  await subscription.unsubscribe()
}