import { useCallback, useEffect, useRef, useState } from 'react'
import { useVoiceStore } from '../store/voice.store'
import { MAX_VOICE_SECONDS } from '../utils/voice'

export type RecorderStatus = 'idle' | 'starting' | 'recording'

export interface VoiceRecording {
  file: File
  duration: number
  waveform: number[]
}

const BAR_COUNT = 40
const SAMPLE_MS = 60
const MIN_SECONDS = 1
const BITRATE = 32000
const LEVEL_GAIN = 5
const MIME_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4']

const silence = Array<number>(BAR_COUNT).fill(0)
function buildWaveform(history: number[]) {
  if (history.length === 0) return silence

  const bars = Array.from({ length: BAR_COUNT }, (_, index) => {
    const start = Math.floor((index * history.length) / BAR_COUNT)
    const end = Math.max(start + 1, Math.floor(((index + 1) * history.length) / BAR_COUNT))
    const slice = history.slice(start, end)

    return slice.reduce((sum, value) => sum + value, 0) / slice.length
  })

  const peak = Math.max(...bars)

  if (peak === 0) return silence

  return bars.map((value) => Math.round((value / peak) * 100))
}
function pickMimeType() {
  return MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type))
}

function extensionFor(type: string) {
  if (type.includes('ogg')) return 'ogg'
  if (type.includes('mp4')) return 'mp4'
  return 'webm'
}

function micErrorMessage(error: unknown) {
  const name = error instanceof DOMException ? error.name : ''

  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return 'Microphone access is blocked. Allow it in your browser settings.'
  }
  if (name === 'NotFoundError') return 'No microphone was found'
  if (name === 'NotReadableError') return 'Your microphone is being used by another app'

  return 'Could not start recording'
}

export function useVoiceRecorder(onLimit?: (recording: VoiceRecording) => void) {
  const [status, setStatus] = useState<RecorderStatus>('idle')
  const [seconds, setSeconds] = useState(0)
  const [levels, setLevels] = useState<number[]>(silence)
  const [error, setError] = useState('')

  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const contextRef = useRef<AudioContext | null>(null)
  const timerRef = useRef<number | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const historyRef = useRef<number[]>([])
  const startedAtRef = useRef(0)
  const aliveRef = useRef(true)
  const limitRef = useRef(onLimit)

  useEffect(() => {
    limitRef.current = onLimit
  })

  const release = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }

    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null

    void contextRef.current?.close()
    contextRef.current = null
    recorderRef.current = null
  }, [])

  const reset = useCallback(() => {
    setStatus('idle')
    setSeconds(0)
    setLevels(silence)
  }, [])

  const cancel = useCallback(() => {
    const recorder = recorderRef.current

    if (recorder) {
      recorder.onstop = null
      if (recorder.state !== 'inactive') recorder.stop()
    }

    release()
    reset()
  }, [release, reset])

  const stop = useCallback((): Promise<VoiceRecording | null> => {
    const recorder = recorderRef.current

    if (!recorder || recorder.state === 'inactive') return Promise.resolve(null)

    const elapsed = (Date.now() - startedAtRef.current) / 1000

    return new Promise((resolve) => {
      recorder.onstop = () => {
        const type = recorder.mimeType || 'audio/webm'
        const blob = new Blob(chunksRef.current, { type })

        release()
        reset()

        if (elapsed < MIN_SECONDS) {
          setError('Recording is too short')
          resolve(null)
          return
        }

        resolve({
          file: new File([blob], `voice-note.${extensionFor(type)}`, { type }),
          duration: Math.min(MAX_VOICE_SECONDS, Math.round(elapsed)),
          waveform: buildWaveform(historyRef.current),
        })
      }

      recorder.stop()
    })
  }, [release, reset])

  const start = useCallback(async () => {
    if (recorderRef.current) return

    setError('')

    if (useVoiceStore.getState().status !== 'idle') {
      setError('Leave the voice channel to record a voice note')
      return
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Recording is not supported in this browser')
      return
    }

    setStatus('starting')

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      })

      if (!aliveRef.current) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }

      streamRef.current = stream

      const recorder = new MediaRecorder(stream, {
        mimeType: pickMimeType(),
        audioBitsPerSecond: BITRATE,
      })
      const context = new AudioContext()
      const analyser = context.createAnalyser()
      analyser.fftSize = 256
      const samples = new Uint8Array(analyser.fftSize)
      context.createMediaStreamSource(stream).connect(analyser)
      void context.resume()
      contextRef.current = context

      chunksRef.current = []
      historyRef.current = []
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data)
      }
      recorder.onerror = () => {
        cancel()
        setError('Recording failed')
      }

      recorderRef.current = recorder
      startedAtRef.current = Date.now()
      recorder.start(1000)
      setStatus('recording')

      timerRef.current = window.setInterval(() => {
        analyser.getByteTimeDomainData(samples)

        let sum = 0
        for (const value of samples) {
          const centered = (value - 128) / 128
          sum += centered * centered
        }

        const rms = Math.sqrt(sum / samples.length)
        const level = Math.min(1, rms * LEVEL_GAIN)

        historyRef.current.push(rms)
        const elapsed = Date.now() - startedAtRef.current

        setLevels((previous) => [...previous.slice(1), level])
        setSeconds(Math.floor(elapsed / 1000))

        if (elapsed >= MAX_VOICE_SECONDS * 1000) {
          void stop().then((recording) => {
            if (recording) limitRef.current?.(recording)
          })
        }
      }, SAMPLE_MS)
    } catch (caught) {
      release()
      setStatus('idle')
      setError(micErrorMessage(caught))
    }
  }, [cancel, release, stop])

  useEffect(() => {
    aliveRef.current = true

    return () => {
      aliveRef.current = false
      cancel()
    }
  }, [cancel])

  return { status, seconds, levels, error, start, stop, cancel }
}