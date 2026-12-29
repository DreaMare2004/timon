import React from 'react'
import { NavLink } from '@timon/ui'

const h = React.createElement
const ROUTE = '/hello'

/** Takes the size and the colour the menu gives it, like the product's own icons. */
function HelloIcon({ className }) {
  return h(
    'svg',
    {
      className, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
    },
    h('circle', { cx: 12, cy: 12, r: 10 }),
    h('path', { d: 'M8 14s1.5 2 4 2 4-2 4-2' }),
    h('path', { d: 'M9 9h.01' }),
    h('path', { d: 'M15 9h.01' }),
  )
}

// The product's own menu row: folded or unfolded rail, active page, menu editor.
const HelloNav = () => h(NavLink, { href: ROUTE, label: 'Hello', icon: HelloIcon })

/** @param {import('@timon-ai/sdk').ClientContext} ctx */
export function apply(ctx) {
  function Greeting() {
    const [message, setMessage] = React.useState('Loading…')
    React.useEffect(() => {
      let active = true
      ctx.api('hello')
        .then((response) => {
          if (!response.ok) throw new Error('unavailable')
          return response.json()
        })
        .then((body) => { if (active) setMessage(String(body.greeting)) })
        .catch(() => { if (active) setMessage('The plugin is unavailable') })
      return () => { active = false }
    }, [])
    return h('p', { style: { margin: '8px 0 0' } }, message)
  }

  const HelloWidget = () => h('section', { style: { padding: 16 } }, h('strong', null, 'Hello'), h(Greeting))
  const HelloPage = () => h('main', { style: { padding: 24 } }, h('h1', { style: { fontSize: 20, fontWeight: 600 } }, 'Hello'), h(Greeting))

  const disposers = [
    // `key` is the page's address: with it the entry can be moved and hidden like any other.
    ctx.slots.register({ slot: 'nav.item', key: ROUTE }, HelloNav),
    ctx.slots.register({ slot: 'page', key: ROUTE }, HelloPage),
    ctx.slots.register({ slot: 'cockpit.widget' }, HelloWidget),
  ]
  return () => { for (const dispose of disposers.reverse()) dispose() }
}
