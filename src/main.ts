import '@fontsource/cinzel/latin-700.css'
import '@fontsource/alegreya-sans/latin-500.css'
import '@fontsource/alegreya-sans/latin-700.css'
import './style.css'
import { art, coin, compass, heart, icon, logo } from './art.ts'
import { events, foes, Game, priorities, relics, resale, upgradePrice, weapons, type Tower } from './game.ts'
import { bearing, clamp, sites, tideNames } from './island.ts'
import { View } from './view.ts'

const el = (id: string) => document.getElementById(id)!
const canvas = el('world') as HTMLCanvasElement
el('ui').innerHTML = `
<div id="shade"></div>
<div id="sites">${sites.map((s, i) => `<button data-site="${i}" aria-label="Platform ${i + 1}${s.high ? ', elevated' : ''}" class="site">${icon('Plus')}</button>`).join('')}</div>
${[0, 1].map((i) => `<button id="port${i}" class="port" data-action="roster" aria-label="Inspect landing"><span>${icon('Skull')}</span></button>`).join('')}
<header><div class="name">${logo}<h1>Drowned Coast</h1></div>
<div id="stats">${heart}<strong id="hp">20</strong><small>/ 20</small><i></i>${coin}<strong id="gold">150</strong></div>
<button id="relics" data-action="inventory"></button></header>
<div id="wave"><div id="wave-title"></div><div class="tide">${icon('Waves')} <span id="tide"></span></div></div>
<nav>
<button class="round" data-action="sound" title="Toggle sound (M)" aria-label="Toggle sound" id="sound"></button>
<button class="round" data-action="guide" title="Keeper’s guide (H)" aria-label="Keeper’s guide">${icon('BookOpen')}</button>
<button class="round" data-action="pause" title="Pause (Space)" aria-label="Pause">${icon('Pause')}</button>
</nav>
<div id="camera"><button id="compass" data-action="reset" aria-label="Reset camera" title="Reset view · Drag to rotate · Shift-drag to pan">${compass}</button>
<div><button class="round" data-action="in" title="Zoom in" aria-label="Zoom in">${icon('Plus')}</button><button class="round" data-action="out" title="Zoom out" aria-label="Zoom out">${icon('Minus')}</button></div></div>
<div id="action"></div><div id="command"></div><div id="toast" role="status"></div>
<div id="overlay" hidden></div>`

const view = new View(canvas)
const buttons = [...document.querySelectorAll<HTMLButtonElement>('.site')]
let game = new Game(),
  speed = 1,
  kind = -1,
  selected = -1,
  hover = -1,
  moving = false,
  aiming = false
let modal = '',
  timer = 0
let sound = true,
  audio: AudioContext | undefined
function tone(hz = 520, length = 0.11, volume = 0.043, type: OscillatorType = 'sine') {
  if (!sound || !audio || audio.state !== 'running') return
  const t = audio.currentTime,
    o = audio.createOscillator(),
    gain = audio.createGain()
  o.type = type
  o.frequency.setValueAtTime(hz, t)
  o.frequency.exponentialRampToValueAtTime(hz * 0.66, t + length)
  gain.gain.setValueAtTime(volume, t)
  gain.gain.exponentialRampToValueAtTime(0.001, t + length)
  o.connect(gain).connect(audio.destination)
  o.start()
  o.stop(t + length)
}
function wire() {
  game.onShot = (shot) => {
    view.shot(shot)
    tone([112, 367, 830][shot.kind], 0.17, 0.026, 'triangle')
  }
  game.onLeak = () => {
    tone(104, 0.36, 0.11, 'sawtooth')
    el('shade').animate([{ boxShadow: 'inset 0 0 120px #e82b21' }, { boxShadow: 'none' }], 420)
  }
}
wire()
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
const close = `<button class="close" data-action="close" aria-label="Close">${icon('X')}</button>`
function open(name: string) {
  modal = name
  let title = '',
    body = ''
  const end = game.phase === 'lost' || game.phase === 'won'
  if (name === 'pause' || end) {
    title = end ? (game.phase === 'won' ? 'The light endures' : 'The light went out') : 'Paused'
    body = `<p>Wave ${game.level + 1} of 5　·　${game.kills} enemies defeated</p>
    ${end ? '' : '<button class="gold" data-action="close">Resume</button>'}
    <button class="${end ? 'gold' : 'muted'}" data-action="restart">${icon('RotateCcw')} New run</button>`
  } else if (name === 'guide') {
    title = 'Keeper’s guide'
    body = `<p>Keep the lighthouse burning for five waves. Choose a tower, then press a <b>+</b> on the island. Elevated foundations grant 16% more range.</p>
    ${weapons.map((w, i) => `<div class="entry">${art[i]}<div><b>${w.name}</b> · ${w.info}<br>In the light · ${w.special}</div></div>`).join('')}
    <p>The rotating beam stores a special shot in each tower it crosses. During battle, select <b>Focus</b> and aim at a tower to charge it. Each use costs 50 energy.</p>
    <p>Inspect a tower to set targeting. Between waves you can upgrade, sell for 80% or relocate once. Watch for new landings as the water falls.</p>
    <p class="help">Drag to rotate · Shift-drag or right-drag to pan · Scroll or pinch to zoom · Compass resets view. Keys 1–3 select a tower, F aims, Space pauses, Esc cancels.</p>`
  } else if (name === 'inventory') {
    title = 'Your relics'
    body =
      game.relics.map((r) => `<p><b>${r}</b><br>${relics[r]}</p>`).join('') +
      game.discoveries
        .map((v, i) => `<p><b>${events[i].options[v][0]}</b><br>${events[i].options[v][1]}</p>`)
        .join('')
  } else if (name === 'roster') {
    title = 'Wave ' + (game.level + 1)
    body =
      foes
        .map((f, i) => {
          const count = game.wave.filter((k) => k === i).length
          return count
            ? `<p><b>${count} × ${f.name}</b><br>${Math.round(f.hp * (1 + 0.18 * game.level))} health · ${f.leak} lighthouse damage</p>`
            : ''
        })
        .join('') +
      `<p>West landing · ${game.wave.filter((_, i) => !game.lane(i)).length} ${game.level >= 2 ? '　East landing · ' + game.wave.filter((_, i) => game.lane(i)).length : ''}</p>`
  } else if (name === 'draft') {
    title = 'Choose a relic'
    body = `<p>Wave ${game.level} cleared · 65 gold recovered</p><div class="choices">${game.choices.map((r, i) => `<button data-action="choose" data-index="${i}">${icon('Gem')}<b>${r}</b>${relics[r]}</button>`).join('')}</div>`
  } else if (name === 'discovery') {
    const event = events[game.discoveries.length]
    title = event.name
    body = `<p>${event.story}</p><div class="choices">${event.options.map(([name, effect], i) => `<button data-action="choose" data-index="${i}">${icon(i ? 'Sun' : 'Shield')}<b>${name}</b>${effect}</button>`).join('')}</div>`
  }
  el('overlay').hidden = false
  el('overlay').innerHTML =
    `<section class="panel" role="dialog" aria-modal="true" aria-label="${title}">${locked() ? '' : close}<h2>${title}</h2>${body}</section>`
  el('overlay').querySelector('button')?.focus({ preventScroll: true })
}
function locked() {
  return ['won', 'lost', 'draft', 'discovery'].includes(game.phase)
}
function dismiss() {
  if (locked()) return
  modal = ''
  el('overlay').hidden = true
}
function displayTower(t: Tower) {
  const w = weapons[t.kind]
  return `<div class="inspect panel">${close}<div class="entry">${art[t.kind]}<div><b>${w.name} · Lv. ${t.rank}</b><br>${w.special}${sites[t.site].high ? ' · Elevated' : ''}</div></div>
  <div class="rows"><button data-action="priority" title="Cycle targeting priority">${icon('Crosshair')}${priorities[t.priority]}</button>
  ${
    game.phase === 'plan'
      ? `<button data-action="move" ${game.relocated ? 'disabled' : ''}>Move</button>
  <button data-action="sell">Sell ${coin}${resale(t)}</button>
  ${t.rank < 3 ? `<button data-action="upgrade" ${game.gold < upgradePrice(t) ? 'disabled' : ''}>Upgrade ${coin}${upgradePrice(t)}</button>` : ''}`
      : ''
  }</div></div>`
}
function drawHud() {
  const { phase, level } = game
  el('wave-title').innerHTML = `Wave ${level + 1} <small>/ 5</small>`
  el('tide').textContent = tideNames[level]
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
            ? 'Choose a platform'
            : ''
      el('action').innerHTML = `${hint ? `<div class="hint panel">${hint}${close}</div>` : ''}
      <div class="cards">${weapons
        .map(
          (
            w,
            i,
          ) => `<button aria-label="${w.name}, ${w.price} gold" data-action="build" data-index="${i}" class="card ${i === kind ? 'selected' : ''}" ${w.price > game.gold ? 'disabled' : ''}>
        <kbd>${i + 1}</kbd>${art[i]}<b>${w.name}</b><span>${coin}${w.price}</span>
        <div class="tooltip">${w.info}<br><em>Beam · ${w.special}</em></div>
      </button>`,
        )
        .join('')}</div>`
    } else
      el('action').innerHTML =
        `<button id="focus" class="panel" data-action="focus">${icon('Sun')} Focus <span id="energy"></span><kbd>F</kbd></button>`
    el('command').innerHTML =
      phase === 'plan'
        ? `
    <button data-action="roster" id="incoming">${icon('Skull')}${level === 0 ? '8 Drowned' : level === 4 ? 'Admiral + 29' : game.wave.length + ' incoming'}${icon('ChevronRight')}</button>
    <button class="gold" data-action="start">${icon('Swords')}Start Wave</button>`
        : `<div class="battle panel"><span>${icon('Skull')} <span id="remaining"></span></span><button data-action="speed">${icon('FastForward')} ${speed}×</button></div>`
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
    b.title = empty ? (sites[i].high ? 'Elevated platform · +16% range' : 'Build a tower') : 'Inspect tower'
  })
  el('port0').hidden = phase !== 'plan'
  el('port1').hidden = phase !== 'plan' || level < 2
  counts()
}
function set(id: string, n: number | string) {
  const o = el(id)
  if (o && o.textContent !== String(n)) o.textContent = String(n)
}
function counts() {
  set('hp', game.hp)
  set('gold', game.gold)
  if (game.phase === 'fight') {
    set('remaining', game.wave.length - game.spawned + game.enemies.length)
    if (el('focus')) {
      set('energy', Math.floor(game.energy) + '/100')
      ;(el('focus') as HTMLButtonElement).disabled = game.energy < 50 || game.focused > 0
    }
  }
}
function place(i: number) {
  if (game.build(kind, i)) {
    tone(337, 0.28)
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
      sound = !sound
      break
    case 'pause':
    case 'inventory':
    case 'roster':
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
      tone(660, 0.66, 0.08)
      break
    case 'restart':
      game = new Game()
      wire()
      clear()
      speed = 1
      view.reset()
      dismiss()
      break
    case 'speed':
      speed = speed === 1 ? 2 : 1
      break
    case 'choose':
      game.choose(i)
      if (locked()) return open(game.phase)
      dismiss()
      break
    case 'focus':
      if (game.phase !== 'fight' || game.energy < 50 || game.focused) return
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
      if (t) game.manage(t, 'upgrade')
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
  if (!audio && window.AudioContext) audio = new AudioContext()
  if (audio?.state === 'suspended') void audio.resume()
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
  if (moved) return
  if (aiming && e.button === 0) game.focus(bearing(view.atScreen(e.clientX, e.clientY)))
  clear()
  drawHud()
}
for (const [i, b] of buttons.entries()) {
  b.onpointerenter = () => (hover = i)
  b.onpointerleave = () => (hover = -1)
}
document.addEventListener('keydown', (e) => {
  if (e.repeat || e.altKey || e.metaKey || e.ctrlKey) return
  if (e.code === 'Space' || e.key === 'Escape') {
    e.preventDefault()
    if (!locked())
      action(
        modal || (e.key === 'Escape' && (selected !== -1 || kind !== -1 || aiming || moving))
          ? 'close'
          : 'pause',
      )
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
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.phase === 'fight' && !modal) open('pause')
})
function moveHud() {
  const size = clamp(view.scale * 1.47, 34, 120) + 'px'
  buttons.forEach((b, i) => {
    if (b.hidden) return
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
  el('rose').style.transform = 'rotate(' + -view.heading + 'rad)'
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
      tone(780, 0.75)
    }
  }
  counts()
  const site = kind >= 0 && game.free(hover) ? hover : selected
  view.draw(game, dt, site, kind >= 0 ? kind : (tower()?.kind ?? -1))
  moveHud()
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
