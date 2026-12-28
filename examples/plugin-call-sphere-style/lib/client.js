import React from 'react'
import { createTranslator, useCallSphere } from '@timon/ui'

/**
 * A style for the call sphere: the person and the agent as two bodies in orbit,
 * each growing with its own voice.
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

const t = createTranslator({ en: { orbit: 'Orbit' }, fr: { orbit: 'Orbite' } })

const TRACK = 25
/** Turns per second, by what is going on. */
const PACE = { hearing: 0.12, listening: 0.05, working: 0.45, speaking: 0.18 }

function Orbit() {
  const { activity, levels } = useCallSphere()
  const svg = React.useRef(null)
  const now = React.useRef(activity)
  now.current = activity

  React.useEffect(() => {
    const [person, agent] = svg.current.querySelectorAll('[data-body]')
    const stillness = window.matchMedia('(prefers-reduced-motion: reduce)')
    let turn = 0
    let last = null
    let frame = 0

    const place = (body, angle, level) => {
      body.setAttribute('cx', (Math.cos(angle) * TRACK).toFixed(2))
      body.setAttribute('cy', (Math.sin(angle) * TRACK).toFixed(2))
      body.setAttribute('r', (6 + 8 * level).toFixed(2))
    }
    const draw = (time) => {
      frame = requestAnimationFrame(draw)
      const heard = levels()
      const still = stillness.matches
      if (!still) turn += (PACE[now.current] ?? PACE.listening) * Math.min(0.1, (time - (last ?? time)) / 1000)
      last = time
      const angle = turn * 2 * Math.PI
      place(person, angle + Math.PI, still ? 0 : heard.person)
      place(agent, angle, still ? 0 : heard.voice)
      person.style.opacity = still ? 0.5 + 0.5 * heard.person : ''
      agent.style.opacity = still ? 0.5 + 0.5 * heard.voice : ''
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [levels])

  const e = React.createElement
  return e('svg', { ref: svg, viewBox: '-50 -50 100 100', width: '100%', height: '100%' },
    // The disc: the mark of the microphone sits on its edge.
    e('circle', { r: 41, fill: 'hsl(var(--muted))' }),
    e('circle', { r: 5, fill: 'hsl(var(--primary))', opacity: 0.35 }),
    e('circle', { 'data-body': 'person', cx: -TRACK, r: 6, fill: 'hsl(var(--foreground))' }),
    e('circle', { 'data-body': 'agent', cx: TRACK, r: 6, fill: 'hsl(var(--primary))' }))
}

export function apply(ctx) {
  return ctx.slots.register({ slot: 'call.sphere.style', key: 'orbit', sphere: { label: t('orbit') } }, Orbit)
}
