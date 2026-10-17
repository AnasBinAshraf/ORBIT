import { useVoiceStore } from '../store/voice.store'

const SAMPLE_INTERVAL_MS = 100
const FFT_SIZE = 512
// Below this loudness (0 to 1) we treat the stream as silence.
const SPEECH_THRESHOLD = 0.02
// Keeps the highlight on briefly so it doesn't flicker between words.
const HOLD_MS = 300

interface Watcher {
  source: MediaStreamAudioSourceNode
  analyser: AnalyserNode
  lastLoudAt: number
  level: number
}

const watchers = new Map<string, Watcher>()
const samples = new Uint8Array(FFT_SIZE)

let context: AudioContext | null = null
let timer: number | null = null

function getContext() {
  context ??= new AudioContext()

  if (context.state === 'suspended') void context.resume()

  return context
}

// 0 = silent, 1 = quiet, 2 = normal, 3 = loud
function toLevel(loudness: number) {
  if (loudness < SPEECH_THRESHOLD) return 0
  if (loudness < 0.06) return 1
  if (loudness < 0.15) return 2
  return 3
}

function measure(analyser: AnalyserNode) {
  analyser.getByteTimeDomainData(samples)

  // Samples are centred on 128; this is the root mean square of the wave.
  let sum = 0
  for (const value of samples) {
    const centred = (value - 128) / 128
    sum += centred * centred
  }

  return Math.sqrt(sum / samples.length)
}

function sample() {
  const now = performance.now()

  for (const [userId, watcher] of watchers) {
    let level = toLevel(measure(watcher.analyser))

    if (level > 0) {
      watcher.lastLoudAt = now
    } else if (now - watcher.lastLoudAt < HOLD_MS) {
      level = Math.min(watcher.level, 1)
    }

    if (level !== watcher.level) {
      watcher.level = level
      useVoiceStore.getState().setSpeaking(userId, level)
    }
  }
}

export function watchSpeaking(userId: string, stream: MediaStream) {
  stopWatchingSpeaker(userId)

  if (stream.getAudioTracks().length === 0) return

  const audioContext = getContext()
  const analyser = audioContext.createAnalyser()
  analyser.fftSize = FFT_SIZE

  const source = audioContext.createMediaStreamSource(stream)
  source.connect(analyser)

  watchers.set(userId, { source, analyser, lastLoudAt: 0, level: 0 })
  timer ??= window.setInterval(sample, SAMPLE_INTERVAL_MS)
}

export function stopWatchingSpeaker(userId: string) {
  const watcher = watchers.get(userId)
  if (!watcher) return

  watcher.source.disconnect()
  watchers.delete(userId)
  useVoiceStore.getState().setSpeaking(userId, 0)

  if (watchers.size === 0 && timer !== null) {
    window.clearInterval(timer)
    timer = null
  }
}

export function stopWatchingAll() {
  for (const userId of [...watchers.keys()]) stopWatchingSpeaker(userId)

  void context?.close()
  context = null
}