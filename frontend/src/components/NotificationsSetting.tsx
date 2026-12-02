import { usePushNotifications } from '../hooks/usePushNotifications'
import { isInstalledApp } from '../utils/pwa'
import sectionStyles from '../styles/components/SettingsSection.module.css'
import styles from '../styles/components/ReceiptsSetting.module.css'

export default function NotificationsSetting() {
  const { status, busy, error, enable, disable } = usePushNotifications()

  if (!isInstalledApp() || status === 'checking' || status === 'unsupported') return null

  const blocked = status === 'blocked'
  const enabled = status === 'on'

  return (
    <section className={sectionStyles.section}>
      <h2 className={sectionStyles.heading}>Notifications</h2>

      <div className={styles.row}>
        <div className={styles.text}>
          <span id="push-label" className={sectionStyles.label}>
            Push notifications on this device
          </span>
          <p className={sectionStyles.description}>
            {blocked
              ? 'Blocked in your browser settings. Allow notifications for Orbit there, then reload.'
              : 'Get alerts for mentions, replies and direct messages while Orbit is closed. This only applies to this device.'}
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-labelledby="push-label"
          className={enabled ? `${styles.switch} ${styles.switchOn}` : styles.switch}
          onClick={enabled ? disable : enable}
          disabled={busy || blocked}
        />
      </div>

      {error && (
        <p className={sectionStyles.error} role="alert">
          {error}
        </p>
      )}
    </section>
  )
}