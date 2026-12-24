import '@fontsource/alfa-slab-one/latin-400.css'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-800.css'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/barlow/latin-700.css'
import './style.css'
import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import logo from './crest.svg?raw'
import { art, arsenal, coin, compass, heart, icon, tideClock, skull, landingFlag } from './art.ts'
import {
  events,
  foes,
  Game,
  paths,
  priorities,
  relics,
  resale,
  weapons,
  rarity,
  conditions,
  keepers,
  type Keeper,
  type Tower,
} from './game.ts'
import { bearing, clamp, newSeed, tideNames } from './island.ts'
import { foePrint, keeperPrint, relicPrint, chartPrint } from './prints.ts'
import { sound, unlockAudio, toggleSound, tone, wash, bell } from './audio.ts'
import { View } from './view.ts'
import { ticketDrag } from './placement.ts'

const el = (id: string) => document.getElementById(id)!
const canvas = el('world') as HTMLCanvasElement
const url = new URL(location.href)
const seed = url.searchParams.get('seed') ?? ''
const game = new Game(/^\d{1,9}$/.test(seed) ? Number(seed) : newSeed())
const { sites, shores, name: islandName } = game.island
const keeperNames = Object.keys(keepers) as Keeper[]
const keeperIcons = { Lamplighter: 'Flame', Shipwright: 'Hammer', Warden: 'Shield' } as const
const weatherIcon = {
  'Clear skies': 'Sun',
  'Sea mist': 'CloudFog',
  Thunderstorm: 'CloudLightning',
  'Spring tide': 'Waves',
} as const
el('ui').innerHTML = `
<div id="atmosphere" data-sky="${game.condition}"></div><div id="shade"></div>
<div id="sites">${sites.map((s, i) => `<button data-site="${i}" aria-label="Platform ${i + 1}${s.high ? ', elevated' : ''}" class="site">${icon('Plus')}</button>`).join('')}</div>
 ${[0, 1].map((i) => `<button id="port${i}" class="port" data-action="roster" aria-label="Inspect ${shores[i]} landing">${landingFlag}</button>`).join('')}
<header>
<div class="name">${logo}<h1>Drowned <span>Coast</span></h1></div>
<div id="stats"><div class="health">${heart}<strong id="hp">20</strong><small>/20</small><div id="life"></div></div><i></i>${coin}<strong id="gold">150</strong></div>
<button id="relics" data-action="inventory"></button></header>
<div id="wave">
 <div class="wing"><span id="wave-title"></span></div>
 ${tideClock}
 <div class="wing"><span id="tide"></span><div id="marks">${tideNames.map(() => '<i></i>').join('')}</div></div>
</div>
<aside><nav>
<button data-action="sound" title="Toggle sound (M)" aria-label="Toggle sound" id="sound"></button>
<button data-action="guide" title="Keeper’s guide (H)" aria-label="Keeper’s guide">${icon('BookOpen')}</button>
<button data-action="pause" title="Pause (Space)" aria-label="Pause">${icon('Pause')}</button>
</nav>
<button id="weather" data-action="chart" title="${conditions[game.condition]}">${icon(weatherIcon[game.condition])}${game.condition}</button></aside>
<div id="camera">
 <button id="compass" data-action="reset" aria-label="Reset camera" title="Reset view · The gold sweep tracks the beam and the dots mark your towers">${compass}</button>
 <div class="zoom"><button data-action="in" title="Zoom in" aria-label="Zoom in">${icon('Plus')}</button><button data-action="out" title="Zoom out" aria-label="Zoom out">${icon('Minus')}</button></div>
 <button id="chart" data-action="chart" title="Island chart and keepers"></button>
</div>
<div id="action"></div><div id="command"></div><div id="toast" role="status"></div>
<div id="overlay" hidden></div>`

const view = new View(canvas, game.island)
const buttons = [...document.querySelectorAll<HTMLButtonElement>('.site')]
let speed = 1,
  kind = -1,
  selected = -1,
  hover = -1,
  moving = false,
  aiming = false
let modal = '',
  timer = 0
function wire() {
  game.onShot = (shot) => {
    view.shot(shot)
    if (shot.barrel !== (shot.path === 'Twin Hooks' ? -1 : 0)) return
    if (shot.kind === 0) {
      wash(2300, 0.36, 0.147)
      tone(138, 0.43, 0.092, 'triangle', 0.32)
      tone(64, 0.32, 0.064)
    } else if (shot.kind === 1) {
      wash(4900, 0.089, 0.067)
      tone(612, 0.17, 0.037, 'triangle', 0.32)
      tone(214, 0.23, 0.021, 'triangle', 0.87)
    } else if (shot.kind === 2) {
      wash(9600, 0.21, 0.071)
      tone(1210, 0.115, 0.016, 'sawtooth', 0.22)
      tone(704, 0.24, 0.024, 'triangle')
    }
    if (shot.charged) tone(990, 0.32, 0.02)
  }
  game.onLeak = () => {
    tone(104, 0.36, 0.11, 'sawtooth')
    el('shade').animate([{ boxShadow: 'inset 0 0 120px #e82b21' }, { boxShadow: 'none' }], 420)
  }
}
wire()
const drag = ticketDrag(game, buttons, (weapon, site) => {
  if (modal || game.phase !== 'plan') return
  unlockAudio()
  kind = weapon
  place(site)
  drawHud()
})
function notice(msg: string) {
  el('toast').textContent = msg
  el('toast').classList.add('show')
  clearTimeout(timer)
  timer = window.setTimeout(() => el('toast').classList.remove('show'), 2400)
}
function clear() {
  selected = kind = hover = -1
  moving = aiming = false
}
function tower() {
  return game.towers.find((t) => t.site === selected)
}
let returnFocus: HTMLButtonElement | undefined
const close = `<button class="close" data-action="close" aria-label="Close">${icon('X')}</button>`
function open(name: string) {
  drag.cancel()
  if (!modal && document.activeElement instanceof HTMLButtonElement) returnFocus = document.activeElement
  modal = name
  frozen = false
  el('ui').classList.toggle('discovering', name === 'discovery')
  let label = '',
    title = '',
    body = ''
  const end = game.phase === 'lost' || game.phase === 'won'
  if (name === 'pause' || end) {
    title = end ? (game.phase === 'won' ? 'The light endures' : 'The light went out') : 'Paused'
    label = logo
    body = `<p>${islandName} · Seed ${game.island.seed}<br>Wave ${game.level + 1} of 5　·　${game.kills} enemies defeated</p>
    ${end ? '' : '<button class="gold" data-action="close">Resume</button>'}
    <button class="${end ? 'gold' : 'muted'}" data-action="restart">${icon('Map')} New run</button>
    <button class="replay" data-action="replay">${icon('RotateCcw')} Replay this island</button>`
  } else if (name === 'chart') {
    const unlocked = game.level === 0 && game.phase === 'plan'
    title = islandName
    label = `Island chart　·　Seed ${game.island.seed}`
    const print = chartPrint(game.island, game.level, game.level >= game.secondLanding)
    const forecast = conditions[game.condition]
    const nextLanding =
      game.level < game.secondLanding
        ? `${shores[0]} landing first. ${shores[1]} opens on wave ${game.secondLanding + 1}.`
        : 'Both landings are open.'
    const choices = keeperNames
      .map((k, i) => {
        if (!unlocked && k !== game.keeper) return ''
        return `<button data-action="keeper" data-index="${i}" aria-pressed="${game.keeper === k}" ${unlocked ? '' : 'disabled'}>
        ${keeperPrint(k)}<span><b>${k}</b>${keepers[k]}</span></button>`
      })
      .join('')
    body = `<div class="forecast">${print}<div><b>${icon(weatherIcon[game.condition])} ${game.condition}</b>
      ${game.condition === 'Thunderstorm' || game.condition === 'Sea mist' ? forecast : ''} ${nextLanding}</div></div>
    <div class="rule">${unlocked ? 'Choose your keeper' : 'Your keeper'}</div>
    <div class="choices">${choices}</div>
    <button class="gold" data-action="close">Return to island</button>`
  } else if (name === 'refit') {
    const t = tower()!
    const price = game.upgradePrice(t)
    label = `${weapons[t.kind].name} · Level II`
    title = 'Choose a refit'
    body = `<div class="refits">${paths[t.kind]
      .map(
        (path, i) => `
      <button data-action="specialize" data-index="${i}" ${price > game.gold ? 'disabled' : ''}>
        ${arsenal[t.kind][i]}<b>${path.name}</b><span>${path.info}</span>
        <strong>${icon('Sun')}Beam · ${path.special}</strong>
        <span class="price">Refit ${coin} ${price}</span>
      </button>`,
      )
      .join('')}</div>
      <p class="help">${price > game.gold ? `Need ${price - game.gold} more gold. ` : ''}Both paths raise damage by 65%. The choice stays with this tower.</p>`
  } else if (name === 'guide') {
    label = 'Drowned Coast'
    title = 'Keeper’s guide'
    body = `<p>Keep the lighthouse burning for five waves. Drag a tower ticket onto a <b>+</b>, or tap the ticket and platform in either order. Elevated foundations grant 16% more range.</p>
    ${weapons.map((w, i) => `<div class="entry">${art[i]}<div><b>${w.name}</b> · ${w.info}<br>In the light · ${w.special}</div></div>`).join('')}
    <p>A gold star marks towers holding a special shot from the beam. During battle, select <b>Focus</b> and aim at a tower to charge it. Each use costs ${game.focusCost} energy.</p>
    <p>Open the island chart under your gold to change keepers before the first wave. The weather lasts all run. The falling tide reveals two discoveries, each with a permanent choice.</p>
    <p>Inspect a tower to set targeting. At level II, choose a permanent refit. Level III boosts its damage. Between waves you can sell for 80% or relocate once. Watch for new landings as the water falls.</p>
    <p class="help">The compass shows the beam in gold and your tower bearings in turquoise. Drag to rotate · Shift-drag or right-drag to pan · Scroll or pinch to zoom · Compass resets view. Keys 1–3 select a tower, F aims, Space pauses, Esc cancels.</p>`
  } else if (name === 'inventory') {
    label = islandName
    title = 'Your relics'
    body =
      game.relics
        .map(
          (r) =>
            `<div class="entry ${rarity[r]}">${relicPrint(r)}<div><b>${r}</b> <small class="tier">${rarity[r]}</small><br>${relics[r]}</div></div>`,
        )
        .join('') +
      game.island.discoveries
        .filter((d) => game.discoveries[d.kind] !== undefined)
        .map(({ kind }) => {
          const [choice, effect] = events[kind].options[game.discoveries[kind]!]
          return `<p><b>${events[kind].name}</b><br>${choice} · ${effect}</p>`
        })
        .join('')
  } else if (name === 'roster') {
    label = 'Landing report'
    title = 'Wave ' + (game.level + 1)
    body =
      foes
        .map((f, i) => {
          const count = game.wave.filter((k) => k === i).length
          return count
            ? `<div class="crew-row">${foePrint(i)}<div><b>${count} × ${f.name}</b><span>${Math.round(f.hp * (1 + 0.18 * game.level))} health · ${f.leak} lighthouse damage</span></div></div>`
            : ''
        })
        .join('') +
      `<p>${shores[0]} landing · ${game.wave.filter((_, i) => !game.lane(i)).length} ${game.level >= game.secondLanding ? '　' + shores[1] + ' landing · ' + game.wave.filter((_, i) => game.lane(i)).length : ''}</p>`
  } else if (name === 'draft') {
    label = `Wave ${game.level} cleared　·　65 gold recovered`
    title = 'Choose a relic'
    const rewards = game.choices
      .map(
        (r, i) => `<button data-action="choose" class="reward ${rarity[r]}" data-index="${i}">
      <span class="tier">${rarity[r]}</span>${relicPrint(r)}<b>${r}</b><span>${relics[r]}</span></button>`,
      )
      .join('')
    body = `<div class="rewards">${rewards}</div>`
  } else if (name === 'discovery') {
    const kind = game.discovery!.kind
    const event = events[kind]
    const symbols = {
      wreck: ['Anchor', 'Flame'],
      wall: ['Shield', 'HeartPulse'],
      ruins: ['Anvil', 'Telescope'],
      treasure: ['Coins', 'Flag'],
      shrine: ['Heart', 'Sparkles'],
    } as const
    label = `${tideNames[game.level]} discovery`
    title = event.name
    body = `<p>${event.story}</p>
    <div class="find-stats">${heart} ${game.hp} / 20　${coin} ${game.gold}</div>
    <div class="choices">${event.options
      .map(([name, effect], i) => {
        const blocked = kind === 'shrine' && i === 0 && !game.canOfferFlame
        return `<button data-action="choose" data-index="${i}" ${blocked ? 'disabled' : ''}>${icon(symbols[kind][i])}<span><b>${name}</b>${effect}${blocked ? '<br>Requires at least 6 health.' : ''}</span></button>`
      })
      .join('')}</div>`
    bell(987)
  }
  const overlay = el('overlay')
  overlay.hidden = false
  overlay.dataset.sheet = name
  overlay.innerHTML = `<section class="panel" role="dialog" aria-modal="true" aria-label="${title}">
      ${locked() ? '' : close}<div class="rule">${label}</div><h2>${title}</h2>${body}</section>`
  for (const sibling of el('ui').children) if (sibling !== overlay) (sibling as HTMLElement).inert = true
  const initial =
    overlay.querySelector<HTMLButtonElement>('[aria-pressed=true]:enabled') ??
    overlay.querySelector<HTMLButtonElement>('button:enabled')
  initial?.focus({ preventScroll: true })
}
function locked() {
  return ['won', 'lost', 'draft', 'discovery'].includes(game.phase)
}
function dismiss() {
  if (locked()) return
  modal = ''
  el('ui').classList.remove('discovering')
  el('overlay').hidden = true
  for (const sibling of el('ui').children) (sibling as HTMLElement).inert = false
  returnFocus?.focus({ preventScroll: true })
  returnFocus = undefined
}
function displayTower(t: Tower) {
  const w = weapons[t.kind]
  const branch = paths[t.kind].findIndex((p) => p.name === t.path)
  const refit = paths[t.kind][branch]
  return `<div class="inspect panel">${close}<div class="entry">${refit ? arsenal[t.kind][branch] : art[t.kind]}<div><b>${t.path ?? w.name} · Lv. ${t.rank}</b><br>Beam · ${refit?.special ?? w.special}${sites[t.site].high ? ' · Elevated' : ''}</div></div>
  <div class="rows"><button data-action="priority" title="Cycle targeting priority">${icon('Crosshair')}${priorities[t.priority]}</button>
  ${
    game.phase === 'plan'
      ? `<button data-action="move" ${game.relocated ? 'disabled' : ''}>Move</button>
  <button data-action="sell">Sell ${coin}${resale(t)}</button>
  ${t.rank < 3 ? `<button data-action="upgrade" ${t.rank === 2 && game.gold < game.upgradePrice(t) ? 'disabled' : ''}>${t.rank === 1 ? 'Refit' : 'Upgrade'} ${coin}${game.upgradePrice(t)}</button>` : ''}`
      : ''
  }</div></div>`
}
function drawHud() {
  const { phase, level } = game
  el('chart').innerHTML = `<strong>${islandName} ${icon('ChevronRight')}</strong>
    <span>${icon(keeperIcons[game.keeper])}${game.keeper}${level === 0 && phase === 'plan' ? icon('ChevronDown') : ''}</span>`
  el('wave-title').innerHTML = `Wave <b>0${level + 1}</b><small>/05</small>`
  el('tide').textContent = tideNames[level]
  el('marks').style.setProperty('--progress', String((level + 1) * 20) + '%')
  el('bearings').innerHTML = game.towers
    .map((t) => {
      const a = bearing(sites[t.site])
      return `<circle cx="${29 * Math.cos(a)}" cy="${29 * Math.sin(a)}" r="3.3" fill="#58f9db" stroke="#061e2b" stroke-width="1.4"/>`
    })
    .join('')
  el('sweep').lastElementChild!.toggleAttribute('hidden', game.beams.length < 2)
  el('sound').innerHTML = icon(sound ? 'Volume2' : 'VolumeX')
  el('relics').hidden = !game.relics.length
  el('relics').innerHTML = icon('Gem') + game.relics.length + ' relic' + (game.relics.length > 1 ? 's' : '')
  el('ui').classList.toggle('aiming', aiming)
  const t = tower()
  if (phase === 'plan' || phase === 'fight') {
    if (t && !moving) el('action').innerHTML = displayTower(t)
    else if (moving || aiming)
      el('action').innerHTML =
        `<div class="hint panel">${aiming ? 'Aim the beam at a tower' : 'Select an empty platform'} ${close}</div>`
    else if (phase === 'plan') {
      const hint =
        selected !== -1
          ? sites[selected].high
            ? 'Elevated · +16% range'
            : 'Choose a tower'
          : kind !== -1
            ? `${weapons[kind].info} · ${weapons[kind].special}`
            : ''
      el('action').innerHTML = `${hint ? `<div class="hint panel"><span>${hint}</span>${close}</div>` : ''}
      <div class="cards">${weapons
        .map(
          (
            w,
            i,
          ) => `<button aria-label="${w.name}, ${w.price} gold" data-action="build" data-index="${i}" aria-pressed="${i === kind}" class="card ${i === kind ? 'selected' : ''}" ${w.price > game.gold ? 'disabled' : ''}>
        <div class="ticket"><div class="stub"><kbd>${i + 1}</kbd><span>${coin}${w.price}</span></div>${art[i]}<b>${w.name}</b></div>
        <div class="tooltip">${w.info}<br><em>Beam · ${w.special}</em></div>
      </button>`,
        )
        .join('')}</div>`
    } else
      el('action').innerHTML =
        `<button id="focus" class="panel" data-action="focus" title="Aim the light · ${game.focusCost} energy">
    ${icon('Focus')} Focus <span id="energy"></span><kbd>F</kbd><i></i></button>`
    el('command').innerHTML =
      phase === 'plan'
        ? `
    <button data-action="roster" id="incoming">${skull}${level === 0 ? '8 Drowned' : level === 4 ? 'Admiral + 29' : game.wave.length + ' incoming'}${icon('ChevronRight')}</button>
    <button class="signal" data-action="start"><span><i></i>Start Wave</span></button>`
        : `<div class="battle panel"><span>${skull} <span id="remaining"></span></span><button data-action="speed">${icon('FastForward')} ${speed}×</button></div>`
  } else {
    el('command').innerHTML = ''
    el('action').innerHTML =
      phase === 'tide' ? `<div class="panel hint">${icon('Waves')} The tide recedes</div>` : ''
  }
  buttons.forEach((b, i) => {
    const empty = game.free(i)
    b.hidden =
      sites[i].level > level || !(phase === 'plan' || phase === 'fight') || (phase === 'fight' && empty)
    b.classList.toggle('empty', empty)
    b.classList.toggle('selected', selected === i)
    b.classList.toggle('ready', empty && (kind >= 0 || moving))
    const built = game.towers.find((t) => t.site === i)
    b.setAttribute(
      'aria-label',
      built
        ? `${built.path ?? weapons[built.kind].name} level ${built.rank}, platform ${i + 1}`
        : `Platform ${i + 1}${sites[i].high ? ', elevated' : ''}`,
    )
    b.title = empty ? (sites[i].high ? 'Elevated platform · +16% range' : 'Build a tower') : 'Inspect tower'
  })
  el('port0').hidden = phase !== 'plan'
  el('port1').hidden = phase !== 'plan' || level < game.secondLanding
  counts()
}
function set(id: string, n: number | string) {
  const o = el(id)
  if (o && o.textContent !== String(n)) o.textContent = String(n)
}
function counts() {
  if (el('life').dataset.hp !== String(game.hp)) {
    el('life').dataset.hp = String(game.hp)
    el('life').style.setProperty('--hp', game.hp * 5 + '%')
  }
  set('hp', game.hp)
  set('gold', game.gold)
  if (game.phase === 'fight') {
    set('remaining', game.wave.length - game.spawned + game.enemies.length)
    if (el('focus')) {
      set('energy', Math.floor(game.energy) + '/100')
      el('focus').style.setProperty('--energy', Math.floor(game.energy) + '%')
      ;(el('focus') as HTMLButtonElement).disabled = game.energy < game.focusCost || game.focused > 0
    }
  }
}
function place(i: number) {
  if (game.build(kind, i)) {
    wash(760, 0.12, 0.137)
    tone(278, 0.29, 0.045, 'triangle', 0.38)
    clear()
  } else notice('Not enough gold')
}
function selectSite(i: number) {
  if (aiming) {
    game.focus(bearing(sites[i]))
    clear()
    tone(880, 0.38)
  } else if (moving && tower()) {
    if (!game.manage(tower()!, 'move', i)) return notice('Choose an empty platform')
    clear()
  } else if (game.free(i) && kind >= 0) place(i)
  else {
    kind = -1
    selected = selected === i ? -1 : i
  }
  drawHud()
}
function action(cmd: string, i = 0) {
  const t = tower()
  switch (cmd) {
    case 'in':
    case 'out':
      view.zoom = clamp(view.zoom * (cmd === 'in' ? 1.18 : 1 / 1.18), 0.7, 2.5)
      return
    case 'reset':
      view.reset()
      return
    case 'sound':
      toggleSound()
      break
    case 'pause':
    case 'inventory':
    case 'roster':
    case 'chart':
    case 'guide':
      open(cmd)
      return
    case 'close':
      if (modal) dismiss()
      else clear()
      break
    case 'start':
      clear()
      game.start()
      bell(523)
      break
    case 'keeper':
      game.selectKeeper(keeperNames[i])
      drawHud()
      return open('chart')
    case 'replay':
    case 'restart': {
      let next = cmd === 'replay' ? game.island.seed : newSeed()
      if (cmd === 'restart' && next === game.island.seed) next = next === 999999 ? 100000 : next + 1
      url.searchParams.set('seed', String(next))
      if (url.href === location.href) location.reload()
      else location.replace(url)
      return
    }
    case 'speed':
      speed = speed === 1 ? 2 : 1
      break
    case 'choose':
      game.choose(i)
      if (locked()) {
        drawHud()
        return open(game.phase)
      }
      dismiss()
      break
    case 'focus':
      if (game.phase !== 'fight' || game.energy < game.focusCost || game.focused) return
      clear()
      aiming = true
      break
    case 'build':
      if (game.phase !== 'plan') return
      if (game.gold < weapons[i].price) return notice('Not enough gold')
      moving = false
      kind = kind === i ? -1 : i
      if (t) selected = -1
      if (kind >= 0 && selected >= 0) place(selected)
      break
    case 'priority':
      if (t) t.priority = (t.priority + 1) % priorities.length
      break
    case 'move':
      moving = true
      break
    case 'upgrade':
      if (t?.rank === 1) return open('refit')
      if (t && game.manage(t, 'upgrade')) tone(770, 0.38)
      break
    case 'specialize':
      if (t && t.rank === 1 && game.manage(t, 'upgrade', i)) {
        dismiss()
        tone(770, 0.38)
      }
      break
    case 'sell':
      if (t) game.manage(t, 'sell')
      clear()
      break
  }
  drawHud()
}
document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest('button')
  if (!b || (modal && !b.closest('#overlay'))) return
  unlockAudio()
  if (b.dataset.action !== 'sound') tone()
  if (b.dataset.site !== undefined) selectSite(+b.dataset.site)
  else action(b.dataset.action!, Number(b.dataset.index))
})
function zoom(factor: number) {
  view.zoom = clamp(view.zoom * factor, 0.7, 2.5)
}
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    zoom(Math.exp(-0.001 * e.deltaY))
  },
  { passive: false },
)
canvas.oncontextmenu = (e) => e.preventDefault()
const pointers = new Map<number, PointerEvent>()
let moved = false
canvas.onpointerdown = (e) => {
  if (drag.active) return
  pointers.set(e.pointerId, e)
  canvas.setPointerCapture(e.pointerId)
  moved = pointers.size > 1
}
canvas.onpointermove = (e) => {
  const before = pointers.get(e.pointerId)
  if (!before) return
  const dx = e.clientX - before.clientX,
    dy = e.clientY - before.clientY
  if (!moved && Math.hypot(dx, dy) < 4) return
  moved = true
  const other = [...pointers.values()].find((p) => p !== before)
  if (other) {
    const span = (p: PointerEvent) =>
      Math.max(1, Math.hypot(other.clientX - p.clientX, other.clientY - p.clientY))
    zoom(span(e) / span(before))
    view.move(dx * 0.5, dy * 0.5)
  } else if (e.shiftKey || e.buttons !== 1) view.move(dx, dy)
  else view.heading -= dx * 0.009
  pointers.set(e.pointerId, e)
}
canvas.onpointercancel = (e) => pointers.delete(e.pointerId)
canvas.onpointerup = (e) => {
  pointers.delete(e.pointerId)
  if (moved || drag.active) return
  if (aiming && e.button === 0) game.focus(bearing(view.atScreen(e.clientX, e.clientY)))
  clear()
  drawHud()
}
for (const [i, b] of buttons.entries()) {
  b.onpointerenter = () => (hover = i)
  b.onpointerleave = () => (hover = -1)
}
function cancelOrPause() {
  if (drag.cancel() || locked()) return
  action(modal || selected !== -1 || kind !== -1 || aiming || moving ? 'close' : 'pause')
}
document.addEventListener('keydown', (e) => {
  if (e.repeat || e.altKey || e.metaKey || e.ctrlKey) return
  if (drag.active && e.key !== 'Escape') return
  if (e.code === 'Space' && modal && modal !== 'pause' && document.activeElement instanceof HTMLButtonElement)
    return
  if (e.code === 'Space' || e.key === 'Escape') {
    e.preventDefault()
    if (e.key === 'Escape') cancelOrPause()
    else if (!locked()) action(modal ? 'close' : 'pause')
  } else if (!modal) {
    if (['1', '2', '3'].includes(e.key)) action('build', Number(e.key) - 1)
    if (e.code === 'KeyH') action('guide')
    if (e.code === 'KeyM') action('sound')
    if (e.code === 'KeyF') action('focus')
  }
})
window.addEventListener('resize', () => {
  view.resize()
  frozen = false
})
function pauseWave() {
  if (game.phase === 'fight' && !modal) open('pause')
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseWave()
})
if (Capacitor.getPlatform() === 'android') {
  void App.addListener('pause', pauseWave)
  void App.addListener('backButton', () => {
    if (modal === 'pause' || locked()) void App.minimizeApp()
    else cancelOrPause()
  })
}
function moveHud() {
  const size = clamp(view.scale * 1.47, 34, 120) + 'px'
  buttons.forEach((b, i) => {
    if (b.hidden) return
    const charged = game.phase === 'fight' && game.towers.some((t) => t.site === i && t.charged)
    b.classList.toggle('charged', charged)
    const { x, y } = view.padScreen[i]
    b.style.left = x + 'px'
    b.style.top = y + 'px'
    b.style.width = size
  })
  for (let i = 0; i < 2; i++) {
    const m = el('port' + i)
    if (m.hidden) continue
    const { x, y } = view.landing(i, game.level)
    m.style.left = x + 'px'
    m.style.top = y + 'px'
  }
  el('rose').setAttribute('transform', `rotate(${(view.heading * 180) / Math.PI})`)
  el('sweep').setAttribute('transform', `rotate(${(game.angle * 180) / Math.PI})`)
  const tide = game.level - (game.phase === 'tide' ? 1 - game.tide : 0)
  el('waterline').setAttribute('transform', `translate(0 ${-5 + tide * 6.2})`)
}
drawHud()
let last = performance.now()
let frozen = false
function loop(now: number) {
  if (modal && frozen) {
    last = now
    requestAnimationFrame(loop)
    return
  }
  frozen = !!modal
  const dt = modal ? 0 : clamp((now - last) * 0.001, 0, 0.4)
  last = now
  const initial = game.phase
  let remaining = dt * (initial === 'fight' ? speed : 1)
  while (remaining > 0 && game.phase === initial) {
    const step = Math.min(1 / 60, remaining)
    game.tick(step)
    remaining -= step
  }
  if (initial !== game.phase) {
    clear()
    drawHud()
    if (locked()) open(game.phase)
    if (game.phase === 'tide') {
      view.reset()
      wash(1600, 0.96, 0.089, 0.23)
      bell(784)
    }
  }
  counts()
  const site = drag.active ? drag.site : (kind >= 0 || moving) && game.free(hover) ? hover : selected
  const weapon = drag.active ? drag.kind : kind >= 0 ? kind : (tower()?.kind ?? -1)
  view.draw(game, dt, site, weapon)
  moveHud()
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
