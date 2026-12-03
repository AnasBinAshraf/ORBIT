import { useState } from 'react'
import { useInstallPrompt } from '../hooks/useInstallPrompt'
import Button from './Button'
import styles from '../styles/components/InstallButton.module.css'

export default function InstallButton() {
  const { canShow, hasNativePrompt, isIOS, install } = useInstallPrompt()
  const [showSteps, setShowSteps] = useState(false)

  if (!canShow) return null

  function handleClick() {
    if (hasNativePrompt) {
      void install()
    } else {
      setShowSteps((open) => !open)
    }
  }

  return (
    <div className={styles.wrapper}>
      <Button type="button" variant="ghost" onClick={handleClick}>
        Install app
      </Button>

      {showSteps && (
        <div className={styles.steps} role="dialog" aria-label="Install Orbit">
          <p className={styles.title}>Install Orbit</p>
          {isIOS ? (
            <ol className={styles.list}>
              <li>Tap the Share button in Safari</li>
              <li>Choose “Add to Home Screen”</li>
              <li>Tap “Add”</li>
            </ol>
          ) : (
            <>
              <p className={styles.hint}>
                Already installed? Open Orbit from your apps or desktop.
              </p>
              <ol className={styles.list}>
                <li>Open your browser menu (⋮ or ⋯)</li>
                <li>Choose “Install Orbit” or “Add to Home screen”</li>
                <li>In Chrome or Edge you can also click the install icon in the address bar</li>
              </ol>
            </>
          )}
        </div>
      )}
    </div>
  )
}