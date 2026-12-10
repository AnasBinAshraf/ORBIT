type ToneName = 'ring' | 'ringback'

interface Burst {
  at: number
  length: number
}

interface TonePattern {
  frequencies: number[]
  bursts: Burst[]
  cycle: number
  volume: number
}

// All times are in seconds. `cycle` is how long before the pattern repeats.
const PATTERNS: Record<ToneName, TonePattern> = {
  // What the callee hears: a bright double chime.
  ring: {
    frequencies: [523.25, 659.25],
    bursts: [
      { at: 0, length: 0.35 },
      { at: 0.5, length: 0.35 },
    ],
    cycle: 2.5,
    volume: 0.1,
  },
  // What the caller hears: one long, softer tone.
  ringback: {
    frequencies: [440, 480],
    bursts: [{ at: 0, length: 1.2 }],
    cycle: 3.5,
    volume: 0.06,
  },
}

const FADE_IN = 0.03
const FADE_OUT = 0.05

interface Session {
  master: GainNode
  timer: number
}

let context: AudioContext | null = null
let session: Session | null = null
let unlockArmed = false

const noop = () => {}

function getContext(): AudioContext | null {
  if (context) return context

  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext

  if (!Ctor) return null

  context = new Ctor()
  return context
}

/**
 * Browsers keep audio suspended until the user interacts with the page.
 * We listen for the first click or key press and unlock the context then.
 */
export function armAudioUnlock() {
  if (unlockArmed) return
  unlockArmed = true

  const events = ['pointerdown', 'keydown'] as const

  const unlock = () => {
    const ctx = getContext()
    if (!ctx) return

    ctx.resume().then(() => {
      events.forEach((name) => window.removeEventListener(name, unlock))
    }, noop)
  }

  events.forEach((name) => window.addEventListener(name, unlock))
}

function playCycle(ctx: AudioContext, master: GainNode, pattern: TonePattern) {
  const now = ctx.currentTime

  for (const burst of pattern.bursts) {
    const start = now + burst.at
    const end = start + burst.length

    // The envelope shapes the volume so each burst fades in and out.
    const envelope = ctx.createGain()
    envelope.gain.setValueAtTime(0, start)
    envelope.gain.linearRampToValueAtTime(pattern.volume, start + FADE_IN)
    envelope.gain.setValueAtTime(pattern.volume, end - FADE_OUT)
    envelope.gain.linearRampToValueAtTime(0, end)
    envelope.connect(master)

    for (const frequency of pattern.frequencies) {
      const oscillator = ctx.createOscillator()
      oscillator.type = 'sine'
      oscillator.frequency.value = frequency
      oscillator.connect(envelope)
      oscillator.start(start)
      oscillator.stop(end + 0.02)
    }
  }
}

export function startTone(name: ToneName) {
  stopTone()

  const ctx = getContext()
  if (!ctx) return

  const pattern = PATTERNS[name]
  const master = ctx.createGain()
  master.connect(ctx.destination)

  const tick = () => {
    // While suspended, currentTime is frozen. Scheduling now would stack
    // several cycles on top of each other the moment audio unlocks.
    if (ctx.state !== 'running') {
      ctx.resume().catch(noop)
      return
    }

    playCycle(ctx, master, pattern)
  }

  tick()
  const timer = window.setInterval(tick, pattern.cycle * 1000)
  session = { master, timer }
}

export function stopTone() {
  if (!session) return

  const { master, timer } = session
  session = null

  window.clearInterval(timer)

  if (context) {
    master.gain.setTargetAtTime(0, context.currentTime, 0.02)
  }

  window.setTimeout(() => master.disconnect(), 150)
}