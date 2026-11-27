/**
 * Front page exit effect.
 *
 * The logo flashes and bursts into gold sparkles, the sparkles swirl into a ring,
 * a comet forms, rises, then plunges straight down the page. The dashboard comes in
 * from the top, right behind the comet.
 *
 * It draws on its own canvas on top of the whole page, so it keeps playing while
 * the route changes underneath it. No libraries are used.
 */

export interface Point {
  x: number
  y: number
}

export interface SparkleFlightOptions {
  /** Where the burst starts (centre of the front page logo). */
  origin: Point
  /** Called once the screen is fully covered: a safe moment to change route. */
  onCovered?: () => void
}

// Timeline in seconds, counted from the click
const BURST_FADE_IN = 0.9 // the dark stage fades in behind the burst
const SWIRL_START = 1.0 // sparkles stop flying outwards and start to swirl
const LAUNCH = 1.7 // the comet leaves the ring
const COVERED = 2.2 // screen fully covered, the route can change
const EXIT = 4.0 // the comet has left through the bottom of the screen
const END = 5.2 // everything has faded, the canvas is removed

const MAX_DT = 1 / 30
const RIBBON = 0.8 // seconds of glowing ribbon behind the comet
const FEATHER = 150 // soft edge (px) where the dashboard meets the dark stage

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  star: boolean
  rot: number
  spin: number
  phase: number
  /** Cloud sparkles: distance from the comet they like to orbit at. */
  ring: number
  /** Cloud sparkles are pulled around the comet; the others just drift and fade. */
  cloud: boolean
  /** Ambient sparkles swirl for a while, then stay on the screen and twinkle out. */
  ambient: boolean
  /** Cloud: time they have faded out by. Trail: seconds they live. */
  life: number
  age: number
}

const rand = (min: number, max: number) => min + Math.random() * (max - min)
const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
const smooth = (x: number) => {
  const c = clamp01(x)
  return c * c * (3 - 2 * c)
}
const easeOut = (x: number) => 1 - (1 - clamp01(x)) ** 3

function makeSprite(size: number, draw: (ctx: CanvasRenderingContext2D, size: number) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) draw(ctx, size)
  return canvas
}

/** Soft round glow: white core, gold halo */
function makeGlow() {
  return makeSprite(64, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
    g.addColorStop(0, 'rgba(255, 252, 232, 1)')
    g.addColorStop(0.22, 'rgba(255, 226, 140, 0.85)')
    g.addColorStop(0.55, 'rgba(236, 184, 72, 0.22)')
    g.addColorStop(1, 'rgba(236, 184, 72, 0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, s, s)
  })
}

/** Four pointed sparkle with a small glow behind it */
function makeStar() {
  return makeSprite(48, (ctx, s) => {
    const m = s / 2
    const r = s * 0.46
    const halo = ctx.createRadialGradient(m, m, 0, m, m, m)
    halo.addColorStop(0, 'rgba(255, 226, 140, 0.5)')
    halo.addColorStop(1, 'rgba(255, 226, 140, 0)')
    ctx.fillStyle = halo
    ctx.fillRect(0, 0, s, s)

    ctx.beginPath()
    ctx.moveTo(m, m - r)
    ctx.quadraticCurveTo(m, m, m + r, m)
    ctx.quadraticCurveTo(m, m, m, m + r)
    ctx.quadraticCurveTo(m, m, m - r, m)
    ctx.quadraticCurveTo(m, m, m, m - r)
    ctx.closePath()
    const fill = ctx.createLinearGradient(0, m - r, 0, m + r)
    fill.addColorStop(0, '#fffbe6')
    fill.addColorStop(1, '#f2c966')
    ctx.fillStyle = fill
    ctx.fill()
  })
}

export function playSparkleFlight(options: SparkleFlightOptions): () => void {
  const { origin, onCovered } = options

  // ---------- Elements ----------
  const root = document.createElement('div')
  root.setAttribute('aria-hidden', 'true')
  root.style.cssText = 'position:fixed;inset:0;z-index:9999;pointer-events:auto;overflow:hidden;'

  // The dark stage covers the page until the comet wipes it away from the top
  const stage = document.createElement('div')
  stage.style.cssText =
    'position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at 50% 45%,#2b0f1b 0%,#0e0509 58%,#040203 100%);'

  const canvas = document.createElement('canvas')
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;'

  root.append(stage, canvas)
  document.body.append(root)

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    root.remove()
    onCovered?.()
    return () => undefined
  }

  const glow = makeGlow()
  const star = makeStar()

  let width = 0
  let height = 0
  let scale = 1 // distances and speeds follow the screen size

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    width = window.innerWidth
    height = window.innerHeight
    scale = Math.min(1.4, Math.max(0.6, Math.min(width, height) / 720))
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  resize()
  window.addEventListener('resize', resize)

  // ---------- State ----------
  const particles: Particle[] = []
  const trail: { x: number; y: number; t: number }[] = []
  let time = 0
  let last = performance.now()
  let frame = 0
  let covered = false
  let head: Point = { ...origin }
  let headVelocity: Point = { x: 0, y: 0 }
  let trailDebt = 0
  let finished = false
  // how far down the page the dashboard has come in (the comet leads the way)
  let edge = -FEATHER * 2

  const small = window.innerWidth < 700
  const BURST_COUNT = small ? 420 : 900

  // The initial burst: fast sparkles flying out in every direction
  for (let i = 0; i < BURST_COUNT; i += 1) {
    const angle = rand(0, Math.PI * 2)
    const speed = (120 + 1500 * Math.random() ** 1.7) * scale
    const isStar = Math.random() < 0.38
    particles.push({
      x: origin.x + Math.cos(angle) * rand(0, 14),
      y: origin.y + Math.sin(angle) * rand(0, 14),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: isStar ? rand(7, 17) : rand(2.5, 8),
      star: isStar,
      rot: rand(0, Math.PI),
      spin: rand(-1, 1),
      phase: rand(0, Math.PI * 2),
      ring: 30 + 560 * Math.random() ** 1.15,
      cloud: true,
      ambient: Math.random() < 0.4,
      life: rand(4.0, 5.0),
      age: 0,
    })
  }

  // ---------- Comet path ----------
  function pointOnPath(u: number): Point {
    // starts gently, then drops faster and faster, like falling
    const e = 0.5 * smooth(u) + 0.5 * u ** 1.5
    // rises to the upper right, curls over, then falls straight down past the bottom edge
    const p0 = origin
    const p1 = { x: width * 0.82, y: -height * 0.5 }
    const p2 = { x: width * 0.3, y: height * 0.05 }
    const p3 = { x: width * 0.5, y: height * 1.3 }
    const a = (1 - e) ** 3
    const b = 3 * (1 - e) ** 2 * e
    const c = 3 * (1 - e) * e ** 2
    const d = e ** 3
    const x = a * p0.x + b * p1.x + c * p2.x + d * p3.x
    const y = a * p0.y + b * p1.y + c * p2.y + d * p3.y

    // a gentle wave, strongest in the fall
    const wave = Math.sin(e * Math.PI * 6) * Math.sin(e * Math.PI) * 22 * scale * e
    return { x: x + wave, y }
  }

  // ---------- Drawing helpers ----------
  function drawGlow(x: number, y: number, radius: number, alpha: number) {
    if (!ctx || alpha <= 0.002) return
    ctx.globalAlpha = Math.min(1, alpha)
    ctx.drawImage(glow, x - radius, y - radius, radius * 2, radius * 2)
  }

  function drawParticle(p: Particle, alpha: number) {
    if (!ctx || alpha <= 0.01) return
    const twinkle = 0.7 + 0.3 * Math.sin(p.phase + time * 9)
    ctx.globalAlpha = Math.min(1, alpha * twinkle)
    if (p.star) {
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.rot)
      ctx.drawImage(star, -p.size, -p.size, p.size * 2, p.size * 2)
      ctx.restore()
    } else {
      ctx.drawImage(glow, p.x - p.size, p.y - p.size, p.size * 2, p.size * 2)
    }
  }

  function spawnTrail(count: number) {
    for (let i = 0; i < count; i += 1) {
      const isStar = Math.random() < 0.6
      particles.push({
        x: head.x + rand(-7, 7) * scale,
        y: head.y + rand(-7, 7) * scale,
        vx: rand(-95, 95) * scale + headVelocity.x * 0.03,
        vy: rand(-95, 95) * scale + headVelocity.y * 0.03,
        size: isStar ? rand(7, 16) : rand(2, 6),
        star: isStar,
        rot: rand(0, Math.PI),
        spin: rand(-2, 2),
        phase: rand(0, Math.PI * 2),
        ring: 0,
        cloud: false,
        ambient: false,
        life: rand(1.1, 2.1),
        age: 0,
      })
    }
  }

  // ---------- Frame ----------
  function update(dt: number) {
    time += dt

    // The route can change once the screen is fully covered
    if (!covered && time >= COVERED) {
      covered = true
      onCovered?.()
    }

    // Comet head
    const flying = time >= LAUNCH && time < EXIT
    const previous = head
    if (time < LAUNCH) {
      head = { ...origin }
    } else {
      head = pointOnPath((time - LAUNCH) / (EXIT - LAUNCH))
    }
    headVelocity = {
      x: dt > 0 ? (head.x - previous.x) / dt : 0,
      y: dt > 0 ? (head.y - previous.y) / dt : 0,
    }

    if (time >= LAUNCH) trail.push({ x: head.x, y: head.y, t: time })
    while (trail.length > 0 && time - trail[0].t > RIBBON) trail.shift()

    if (flying) {
      trailDebt += dt * 520
      const count = Math.floor(trailDebt)
      trailDebt -= count
      spawnTrail(count)
    }

    // Once the comet is falling, the dashboard follows it down from the top
    if (covered && time > LAUNCH + 0.3 && headVelocity.y > 0) {
      edge = Math.max(edge, head.y)
    }
    if (time >= EXIT) edge = height + FEATHER * 2

    // Sparkles
    const swirl = smooth((time - SWIRL_START) / 1.0)
    const drag = time < SWIRL_START ? 1.1 : 2.2

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i]
      p.age += dt

      if (p.cloud) {
        const dx = p.x - head.x
        const dy = p.y - head.y
        const dist = Math.hypot(dx, dy) || 1
        const ux = dx / dist
        const uy = dy / dist
        // ambient sparkles let go of the comet once it leaves, and stay behind on the screen
        const hold = p.ambient ? 1 - smooth((time - LAUNCH + 0.3) / 0.5) : 1
        const pull = -3.2 * (dist - p.ring * scale) * swirl * hold
        const side = 380 * swirl * hold * (0.35 + p.ring / 500) * scale
        p.vx += (ux * pull - uy * side) * dt
        p.vy += (uy * pull + ux * side) * dt
        if (time > p.life) {
          particles.splice(i, 1)
          continue
        }
      } else if (p.age > p.life) {
        particles.splice(i, 1)
        continue
      }

      const keep = Math.exp(-drag * dt)
      p.vx *= keep
      p.vy *= keep
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.rot += p.spin * dt
    }
  }

  function render() {
    if (!ctx) return
    ctx.clearRect(0, 0, width, height)
    ctx.globalCompositeOperation = 'lighter'

    // dark stage: fades in behind the burst, then is wiped away from the top by the comet
    const stageIn = easeOut(time / BURST_FADE_IN)
    stage.style.opacity = String(stageIn)
    const mask = `linear-gradient(to bottom, transparent ${edge - FEATHER}px, #000 ${edge}px)`
    stage.style.maskImage = mask
    stage.style.setProperty('-webkit-mask-image', mask)
    if (edge > 0) root.style.pointerEvents = 'none'

    // the first flash: a white-gold bloom and a thin horizontal streak
    if (time < 1) {
      const rise = clamp01(time / 0.12)
      const fall = time < 0.12 ? 1 : (1 - (time - 0.12) / 0.88) ** 2
      const flash = rise * fall
      drawGlow(origin.x, origin.y, (70 + 380 * easeOut(time / 0.9)) * scale, flash)
      drawGlow(origin.x, origin.y, 60 * scale, flash)

      const length = 900 * scale * (0.4 + 0.6 * easeOut(time / 0.5))
      const streak = ctx.createLinearGradient(origin.x - length, 0, origin.x + length, 0)
      streak.addColorStop(0, 'rgba(255, 226, 140, 0)')
      streak.addColorStop(0.5, 'rgba(255, 246, 214, 0.9)')
      streak.addColorStop(1, 'rgba(255, 226, 140, 0)')
      ctx.globalAlpha = flash * 0.8
      ctx.fillStyle = streak
      ctx.fillRect(origin.x - length, origin.y - 1.5, length * 2, 3)
    }

    // sparkles
    for (const p of particles) {
      if (p.cloud) {
        const fadeIn = clamp01(p.age / 0.08)
        const fadeOut = clamp01((p.life - time) / 0.8)
        const speed = Math.hypot(p.vx, p.vy)
        if (!p.star && speed > 260 && time < SWIRL_START + 0.4) {
          // fast sparks are drawn as short streaks, like motion blur
          ctx.globalAlpha = Math.min(1, fadeIn * fadeOut * (speed / 700))
          ctx.strokeStyle = '#ffe9a8'
          ctx.lineWidth = Math.max(1, p.size * 0.35)
          ctx.beginPath()
          ctx.moveTo(p.x, p.y)
          ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035)
          ctx.stroke()
        } else {
          drawParticle(p, fadeIn * fadeOut)
        }
      } else {
        const left = 1 - p.age / p.life
        drawParticle(p, left ** 1.2)
      }
    }

    // glowing ribbon behind the comet
    if (trail.length > 1) {
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      for (let i = 1; i < trail.length; i += 1) {
        const age = time - trail[i].t
        const fade = (1 - age / RIBBON) ** 1.5
        const a = trail[i - 1]
        const b = trail[i]
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.globalAlpha = fade * 0.35
        ctx.strokeStyle = '#e8a93c'
        ctx.lineWidth = 30 * fade * scale
        ctx.stroke()
        ctx.globalAlpha = fade * 0.9
        ctx.strokeStyle = '#fff1c4'
        ctx.lineWidth = 5 * fade * scale
        ctx.stroke()
      }
    }

    // the comet head: an elongated glow with a white core
    const headAlpha = smooth((time - LAUNCH) / 0.35) * (time < EXIT ? 1 : 0)
    if (headAlpha > 0.01) {
      const angle = Math.atan2(headVelocity.y, headVelocity.x)
      ctx.save()
      ctx.translate(head.x, head.y)
      ctx.rotate(angle)
      ctx.scale(2.3, 1)
      ctx.globalAlpha = headAlpha * 0.9
      ctx.drawImage(glow, -70 * scale, -70 * scale, 140 * scale, 140 * scale)
      ctx.restore()
      // a fat bright capsule: overlapping glows along the direction of travel
      for (let i = 0; i < 7; i += 1) {
        const back = i * 9 * scale
        drawGlow(
          head.x - Math.cos(angle) * back,
          head.y - Math.sin(angle) * back,
          (30 - i * 2.8) * scale,
          headAlpha,
        )
      }
      drawGlow(head.x, head.y, 14 * scale, headAlpha)
    }

    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }

  function finish() {
    if (finished) return
    finished = true
    window.cancelAnimationFrame(frame)
    window.clearTimeout(failsafe)
    window.removeEventListener('resize', resize)
    root.remove()
  }

  function tick(now: number) {
    const dt = Math.min(MAX_DT, Math.max(0, (now - last) / 1000))
    last = now
    update(dt)
    render()

    if (time >= END) {
      finish()
      return
    }
    frame = window.requestAnimationFrame(tick)
  }

  // If the tab is hidden the animation pauses, so make sure the user still gets through
  const failsafe = window.setTimeout(() => {
    if (!covered) {
      covered = true
      onCovered?.()
    }
    finish()
  }, 12000)

  frame = window.requestAnimationFrame(tick)

  return finish
}