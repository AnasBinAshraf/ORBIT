self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

function readPayload(event) {
  try {
    return event.data ? event.data.json() : {}
  } catch {
    return { body: event.data ? event.data.text() : '' }
  }
}

// Only ever open pages on our own origin, whatever the payload says.
function resolveTarget(url) {
  try {
    const target = new URL(url || '/', self.location.origin)
    return target.origin === self.location.origin ? target.href : self.location.origin + '/'
  } catch {
    return self.location.origin + '/'
  }
}

self.addEventListener('push', (event) => {
  const { title, body, url, tag } = readPayload(event)

  event.waitUntil(
    self.registration.showNotification(title || 'Orbit', {
      body: body || '',
      icon: '/pwa/icon-192.png',
      tag,
      // renotify needs a tag, otherwise showNotification throws.
      // It makes a replaced notification (same DM tag) buzz again.
      renotify: Boolean(tag),
      data: { url },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = resolveTarget(event.notification.data && event.notification.data.url)

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(async (windows) => {
        const existing = windows.find((client) => new URL(client.url).origin === self.location.origin)

        if (existing) {
          try {
            const focused = await existing.focus()
            if (focused && 'navigate' in focused) await focused.navigate(target)
            return
          } catch {
            // fall through and open a fresh window
          }
        }

        await self.clients.openWindow(target)
      }),
  )
})