import React from 'react'
import { createTranslator, useCallSphere } from '@timon/ui'

/**
 * A style for the call sphere: concentric rings, bright green on a dark disc.
 *
 * Each ring follows its neighbour with a delay, so a voice travels as a ripple:
 * the agent's starts at the centre and goes out, the person's starts at the
 * edge and comes in.
 *
 * A style is a drawing and nothing else. `useCallSphere()` gives it who is
 * heard (`activity`) and how loud each side is (`levels()`), never what is said
 * nor a command of the call. What it must respect:
 *   - fill its box, a square of any size, and stay flat inside the disc: Timon
 *     clips the drawing to the square and keeps the clicks for itself;
 *   - read `levels()` in an animation frame and write to the DOM, never into
 *     React state;
 *   - keep still under `prefers-reduced-motion`: here only the light answers.
 *
 * If it throws, Timon draws its default sphere for the rest of the call.
 */

const t = createTranslator({ en: { ripple: 'Ripple' }, fr: { ripple: 'Ondes' } })

const RINGS = 5
/** Radius of the disc, in a box of 100: the 80% the contract asks for. */
const DISC = 40
const INNER = 7
const GAP = 6.6
/** How fast a ring catches up with its neighbour, per second. */
const SPREAD = 14
/** The idle pulse, by what is going on: turns per second, and how deep it goes. */
const PULSE = {
  listening: { pace: 0.25, depth: 0.12 },
  hearing: { pace: 0.25, depth: 0.08 },
  speaking: { pace: 0.4, depth: 0.08 },
  working: { pace: 1.1, depth: 0.45 },
}

// Fixed colours, which a style may only choose when it brings its own
// background: on this dark disc the green reads the same in a light theme as in
// a dark one. To follow the person's theme instead, use its tokens:
// 'hsl(var(--muted))' for the disc and 'hsl(var(--primary))' for the rings.
const BACKGROUND = '#03170c'
const GREEN = '#1dff7a'

/** Each value moves towards the one before it, the first towards `source`. */
function follow(values, source, step) {
  let before = source
  for (let i = 0; i < values.length; i++) {
    values[i] += (before - values[i]) * step
    before = values[i]
  }
}

function Ripple() {
  const { activity, levels } = useCallSphere()
  const svg = React.useRef(null)
  const now = React.useRef(activity)
  now.current = activity

  React.useEffect(() => {
    const rings = [...svg.current.querySelectorAll('[data-ring]')]
    const core = svg.current.querySelector('[data-core]')
    const stillness = window.matchMedia('(prefers-reduced-motion: reduce)')
    const outwards = new Array(RINGS).fill(0)
    const inwards = new Array(RINGS).fill(0)
    let turn = 0
    let last = null
    let frame = 0

    const draw = (time) => {
      frame = requestAnimationFrame(draw)
      const dt = Math.min(0.1, (time - (last ?? time)) / 1000)
      last = time
      const heard = levels()
      const still = stillness.matches
      const pulse = PULSE[now.current] ?? PULSE.listening
      const step = 1 - Math.exp(-SPREAD * dt)
      follow(outwards, heard.voice, step)
      follow(inwards, heard.person, step)
      if (!still) turn += pulse.pace * dt

      rings.forEach((ring, i) => {
        const base = INNER + i * GAP
        // Reduced motion: every ring keeps its place and only its light answers.
        const level = still
          ? Math.max(heard.voice, heard.person)
          : Math.max(outwards[i], inwards[RINGS - 1 - i])
        const idle = still ? 0 : pulse.depth * (0.5 + 0.5 * Math.sin(2 * Math.PI * (turn - i / RINGS)))
        const force = Math.min(1, level + idle)
        ring.setAttribute('r', (still ? base : base + 2.2 * force).toFixed(2))
        ring.setAttribute('stroke-width', (still ? 2 : 1.2 + 3.4 * force).toFixed(2))
        ring.setAttribute('opacity', (0.5 + 0.5 * force).toFixed(3))
      })
      core.setAttribute('r', (still ? 3 : 2.4 + 2.6 * heard.voice).toFixed(2))
      core.setAttribute('opacity', (0.55 + 0.45 * heard.voice).toFixed(3))
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [levels])

  const e = React.createElement
  return e('svg', { ref: svg, viewBox: '-50 -50 100 100', width: '100%', height: '100%' },
    // The disc: the mark of the microphone sits on its edge.
    e('circle', { r: DISC, fill: BACKGROUND }),
    Array.from({ length: RINGS }, (_, i) => e('circle', {
      key: i, 'data-ring': i, r: INNER + i * GAP, fill: 'none', stroke: GREEN, strokeWidth: 2, opacity: 0.5,
    })),
    e('circle', { 'data-core': '', r: 3, fill: GREEN, opacity: 0.55 }))
}

export function apply(ctx) {
  return ctx.slots.register({ slot: 'call.sphere.style', key: 'ripple', sphere: { label: t('ripple') } }, Ripple)
}
