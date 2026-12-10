import { useEffect } from 'react'
import { useCallStore } from '../store/call.store'
import { armAudioUnlock, startTone, stopTone } from '../utils/ringtone'

/**
 * Plays the right tone for the current call state:
 * ring while someone is calling us, ringback while we are calling someone.
 */
export function useCallTones() {
  const ringing = useCallStore((s) => s.incoming !== null)
  const calling = useCallStore((s) => s.outgoing !== null)

  useEffect(() => {
    armAudioUnlock()
  }, [])

  useEffect(() => {
    if (ringing) startTone('ring')
    else if (calling) startTone('ringback')

    return stopTone
  }, [ringing, calling])
}