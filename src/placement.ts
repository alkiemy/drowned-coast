import { art, coin } from './art.ts'
import { weapons, type Game } from './game.ts'
import { clamp } from './island.ts'

// The original ticket keeps pointer capture until release. Small movements still
// generate the normal button click, including on touch screens.
export function ticketDrag(
  game: Game,
  sites: HTMLButtonElement[],
  drop: (kind: number, site: number) => void,
) {
  const tag = document.createElement('div')
  tag.id = 'cargo'
  tag.hidden = true
  tag.setAttribute('aria-hidden', 'true')
  document.body.append(tag)
  let grab: { id: number; x: number; y: number; card: HTMLButtonElement; kind: number } | undefined
  let target = -1
  let suppressClick = false

  function nearest(x: number, y: number) {
    const hit = document.elementFromPoint(x, y)
    if (!hit) return -1
    const button = hit.closest('button')
    if (button && !button.hasAttribute('data-site')) return -1
    if (button?.dataset.site !== undefined) return Number(button.dataset.site)
    let best = -1
    let distance = Infinity
    for (const [i, b] of sites.entries()) {
      if (b.hidden) continue
      const rect = b.getBoundingClientRect()
      const d = Math.hypot(x - rect.left - rect.width / 2, y - rect.top - rect.height / 2)
      if (d < distance && d < Math.max(28, rect.width * 0.63)) {
        best = i
        distance = d
      }
    }
    return best
  }

  function track(e: PointerEvent) {
    if (!grab || grab.id !== e.pointerId) return
    if (tag.hidden) {
      if (Math.hypot(e.clientX - grab.x, e.clientY - grab.y) < 7) return
      tag.hidden = false
      grab.card.classList.add('lifted')
      document.body.classList.add('hauling')
      const weapon = weapons[grab.kind]
      tag.innerHTML =
        art[grab.kind] +
        '<div><strong>' +
        weapon.name +
        ' ' +
        coin +
        weapon.price +
        '</strong><span></span></div>'
    }
    const i = nearest(e.clientX, e.clientY)
    target = game.free(i) ? i : -1
    sites.forEach((b, j) => b.classList.toggle('landing', j === target))
    tag.classList.toggle('valid', target >= 0)
    tag.classList.toggle('blocked', i >= 0 && target < 0)
    const label = tag.querySelector('span')!
    const text =
      target >= 0
        ? (game.island.sites[target].high ? 'Elevated · ' : '') +
          'Range ' +
          game.range(grab.kind, target).toFixed(1)
        : i >= 0
          ? 'Occupied'
          : 'Drop on a +'
    if (label.textContent !== text) label.textContent = text
    const margin = tag.offsetWidth / 2 + 6
    tag.style.left = clamp(e.clientX, margin, innerWidth - margin) + 'px'
    tag.style.top = (e.clientY < 145 ? e.clientY + 42 : e.clientY - tag.offsetHeight - 66) + 'px'
  }

  function cancel() {
    if (!grab) return false
    const { card, id } = grab
    grab = undefined
    if (card.hasPointerCapture(id)) card.releasePointerCapture(id)
    card.classList.remove('lifted')
    document.body.classList.remove('hauling')
    tag.hidden = true
    sites.forEach((b) => b.classList.remove('landing'))
    target = -1
    suppressClick = true
    return true
  }

  document.addEventListener(
    'pointerdown',
    (e) => {
      suppressClick = false
      if (grab) {
        cancel()
        return
      }
      const card = (e.target as Element).closest<HTMLButtonElement>('.card:enabled')
      if (!card || e.button !== 0 || !e.isPrimary || game.phase !== 'plan') return
      grab = { id: e.pointerId, x: e.clientX, y: e.clientY, card, kind: Number(card.dataset.index) }
      card.setPointerCapture(e.pointerId)
    },
    true,
  )
  document.addEventListener('pointermove', track)
  document.addEventListener('pointerup', (e) => {
    if (!grab || e.pointerId !== grab.id) return
    track(e)
    if (tag.hidden) {
      grab = undefined
      return
    }
    const { kind } = grab
    const site = target
    cancel()
    if (site >= 0) drop(kind, site)
  })
  document.addEventListener(
    'click',
    (e) => {
      if (suppressClick && e.detail > 0) {
        e.preventDefault()
        e.stopImmediatePropagation()
        suppressClick = false
      }
    },
    true,
  )
  for (const type of ['pointercancel', 'lostpointercapture'] as const)
    document.addEventListener(type, (e) => {
      if (grab?.id === e.pointerId) cancel()
    })
  window.addEventListener('blur', cancel)
  window.addEventListener('resize', cancel)
  document.addEventListener('visibilitychange', cancel)
  return {
    cancel,
    get active() {
      return !tag.hidden
    },
    get kind() {
      return grab?.kind ?? -1
    },
    get site() {
      return target
    },
  }
}
