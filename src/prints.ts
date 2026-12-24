import type { Keeper, Relic } from './game.ts'
import { beacon, radius, type Island } from './island.ts'

// Small charts use the same coast contours and road distances as the board.
export function chartPrint(island: Island, level: number, both: boolean) {
  const contours = Array.from({ length: 5 }, (_, i) => {
    const points = Array.from({ length: 120 }, (_, j) => {
      const a = (Math.PI * j) / 60
      const r = radius(i) + island.edge(a)
      return [r * Math.cos(a), r * 0.76 * Math.sin(a)].map((v) => v.toFixed(2)).join(',')
    })
    const dry = i <= level
    return `<polygon points="${points.join(' ')}" stroke="${dry ? '#266568' : '#448488'}" stroke-width="${i === level ? 0.38 : 0.12}" fill="${dry ? '#e7cb8d' : 'none'}" stroke-dasharray="${dry ? 'none' : '.5 .28'}"/>`
  })
    .reverse()
    .join('')
  const roads = island.roads
    .map((r, i) => {
      const end = r.ends[level]
      const line = r.points
        .filter((p) => p.d <= end.d)
        .map((p) => p.x.toFixed(2) + ',' + p.z.toFixed(2))
        .join(' ')
      return `<polyline fill="none" points="${line}" stroke="#132a30" stroke-width=".35"/>
      ${i === 0 || both ? `<circle cx="${end.x}" cy="${end.z}" r=".84" fill="#ec4326" stroke="#fff2cf" stroke-width=".35"/>` : ''}`
    })
    .join('')
  const sites = island.sites
    .filter((s) => s.level <= level)
    .map(
      (s) => `<circle cx="${s.x}" cy="${s.z}" r=".52" fill="#fff2cf" stroke="#162d34" stroke-width=".25"/>`,
    )
    .join('')
  return `<svg class="chart-print" viewBox="-17 -12 34 24" role="img" aria-label="Island contour map with active landings in red">
    <path fill="none" d="M-17 0H17M0-12V12M-17-12L17 12M-17 12L17-12" stroke="#275957" stroke-width=".06"/>
    ${contours}${roads}${sites}
    <g transform="translate(${beacon.x} ${beacon.z})" stroke="#102932" stroke-width=".24">
      <path fill="#fff2d9" d="M-1 .5L-.56-2h1.12L1 .5Z"/><path d="M-1-2l1-1.2L1-2Z" fill="#e4412b"/>
    </g><path d="M-14 -10l-.9 3 1-.65 1 .65Z" fill="#132a30"/>
  </svg>`
}

const faces: Record<Keeper, string> = {
  Lamplighter: `
 <path d="M10 72L14 60 26 55 16 45 19 20Q31-2 53 14L62 36 59 56 70 65 70 72Z"/>
 <path fill="var(--paper)" d="M28 25L54 22 57 31 63 38 55 40 55 45 48 53 41 50 42 60 36 60 33 47 33 40 23 38 22 30Z"/>
 <path d="M23 47Q34 43 42 25L34 26 52 21Q31 51 29 52L27 42Z"/>
 <path d="M17 27Q19 5 39 6 57 6 62 23Z" stroke="var(--paper)" stroke-width="2"/>
 <path d="M16 24L63 20 68 27 16 31Z" fill="var(--pigment)" stroke="currentColor" stroke-width="2"/>
 <path d="M35 45L26 63 33 71M44 66l16-6M45 71l17-6M32 10l-4 10M40 9l-1 10M47 11l1 7" fill="none" stroke="var(--paper)" stroke-width="2"/>
 <path d="M44 33l9-3 1 3zm3 3 6-1-3 4zm1 7 8-1-1 3z"/>
 <circle cx="32" cy="39" r="3.4" fill="var(--pigment)"/>`,
  Shipwright: `
 <path d="M10 72l4-11 13-6-4-9-4-1-5-9 1-13 10-8Q47 1 59 21L60 28 69 34 58 39 58 49 53 54 66 66 69 72Z"/>
 <path fill="var(--paper)" d="M23 27L52 19 56 31 63 37 54 39 56 47 35 57 32 42 24 40Z"/>
 <path d="M13 26Q11 15 27 9 39 0 54 11L60 20 70 23 44 27 16 33Z"/>
 <path d="M16 33L56 22" stroke="var(--pigment)" stroke-width="5"/>
 <path d="M48 38L55 38 61 45 49 43 40 48 33 45 37 40Z"/>
 <path d="M26 36L36 35 39 44 51 49 63 45 59 58 45 67 28 54Z"/>
 <path d="M19 50L37 73M33 51L46 60M43 54L52 57M53 53L57 51" fill="none" stroke="var(--paper)" stroke-width="2"/>
 <circle cx="49" cy="31" r="7.2" stroke="var(--paper)" stroke-width="2.1"/>
 <path d="M50 28L46 32M54 30L50 34" stroke="var(--pigment)" stroke-width="2"/>
 <path fill="var(--paper)" d="M29 10h6v4h-6zm-1 6 10-3-4 6Z"/>`,
  Warden: `
 <path d="M9 71L17 49Q14 19 35 7L50 6 65 21 60 47 70 68 64 74Z"/>
 <path d="M42 14L27 32 30 40 56 47 63 39 57 22Z" fill="var(--paper)"/>
 <path d="M24 42Q32 15 42 12L28 43M50 13L58 30 65 22ZM37 29L47 32 41 35ZM51 32L59 28 56 34Z"/>
 <path d="M20 38Q40 46 61 35L68 45Q42 58 19 47Z" fill="var(--pigment)"/>
 <path d="M22 54L55 66M26 63L39 68M57 60L65 55M21 30L29 18M21 37L28 24M31 48L58 41" fill="none" stroke="var(--paper)" stroke-width="2"/>
 <path d="M49 32L44 40 49 40Z"/>
 <path d="M53 51L56 57 63 58 56 60 53 66 51 60 44 58 51 57Z" fill="var(--paper)"/>`,
}
export function keeperPrint(keeper: Keeper) {
  return `<svg class="portrait" aria-hidden="true" viewBox="0 0 80 80">
    <circle cx="40" cy="40" r="38" fill="var(--pigment)" stroke="currentColor" stroke-width="2"/>
    <g fill="currentColor" stroke-linejoin="round">${faces[keeper]}</g></svg>`
}

const etchings: Record<Relic, string> = {
  'Broken Lens': `<circle r="29"/><circle r="24" class="pale"/><circle r="20" stroke-width="1.5"/>
 <path d="M-7-31L5-12 -4-2 8 0 1 13 8 30" stroke="var(--paper)" stroke-width="5" fill="none"/>
 <path d="M-33 -6l-14-4v20l14-4M33-6l14-4v20L33 6"/><path class="pale" d="M-18 3l12-18-3 10Z"/>`,
  'Clockwork Heart': `<path d="M0-15C21-43 55-10 0 32-54-10-22-43 0-15Z"/>
 <g class="pale">${Array.from({ length: 8 }, (_, i) => `<path d="M-3-16h6v8h-6z" transform="rotate(${i * 45})"/>`).join('')}
 <circle r="12"/></g><circle r="7"/><path class="pale" d="M-1-5H1V0L5 2 4 4-1 1Z"/>`,
  'Powder Keg': `<g transform="rotate(-21)">
 <path d="M-19-22Q-26 0-19 25Q-1 34 19 25Q26 0 19-22Z"/>
 <ellipse cy="-22" rx="19" ry="6" class="pale"/>
 <path d="M-9-16Q-15 3-9 28M0-16V28M9-16Q15 3 9 28M-22-10Q0-2 22-10M-22 12Q0 20 22 12" fill="none" stroke="var(--paper)" stroke-width="2"/>
 <path d="M0-21Q0-36 17-33" stroke-width="4" fill="none"/><path d="M20-34l6-10 1 10 13 2-10 4 2 9-7-6-6 5Z"/></g>`,
  'Barbed Steel': `<path d="M-32 27L15-18 1-19 38-32 25 4 21-11 10 1 12 12 4 7-5 16-3 25-12 22-25 35Z"/>
 <path class="pale" d="M-23 25L31-26 4 4ZM14-19L29-25 19-18Z"/>`,
  'Storm Bottle': `<g transform="rotate(17)">
 <path d="M-10-33H10V-28L7-26V-14Q32-2 16 26Q0 35-16 26Q-32-2-7-14V-26L-10-28Z"/>
 <path d="M-6-25H6M-10 22Q0 26 10 22" stroke="var(--paper)" stroke-width="2"/>
 <path class="pale" d="M4-16L-11 7H-1L-7 20 13-1H3Z"/></g>`,
  Spyglass: `<g transform="rotate(-30)">
 <path d="M-35-7L27-14v28L-35 7Z"/><path d="M-37-8h6v16h-6zM24-16h8v32h-8Z"/>
 <path d="M-27-3L21-9 21-6ZM-13-10V10M6-13V13M22-14V14" stroke="var(--paper)" stroke-width="2"/></g>`,
  Sunstone: `<path d="M0-33L26-7 0 32-26-7Z"/><path class="pale" d="M-19-7L-4-23-9-8ZM-19-3L-9-4-3 19ZM-4-9L1-22 7-9ZM11-8L8-18 19-7ZM10-4L19-3 5 17Z"/>`,
  'Ship’s Bell': `<circle r="7" cy="-24"/><circle cy="19" r="8"/>
 <path d="M-28 16C-8 6-26-21 0-21S9 6 28 16L28 19H-28Z"/>
 <path d="M-16 7Q-10 1-11-8Q-8-16 1-16L-5-12-10 5ZM-21 13H21" class="pale" stroke-width="2"/>
 <path d="M-24-12L-32-21M24-12L32-21M25-6L36-7M-25-6L-36-7" fill="none" stroke-width="3"/>`,
  'Treasure Map': `<path d="M-30-16L-10-26 10-18 30-26V17L10 26-10 18-30 26Z"/>
 <g stroke="var(--paper)" fill="none">
 <path d="M-10-23V14M10 23V-15" stroke-width="1"/>
 <path d="M-26 16Q-23-11-9 1T16-4" stroke-width="2.4" stroke-dasharray="3 4"/>
 <path d="M15-14L25-4M25-14L15-4" stroke-width="3"/></g>`,
  'Cold Iron': `<g transform="rotate(17)"><circle cy="-25" r="8"/><circle cy="-25" r="4" class="pale"/>
 <path d="M-3-19H3V21Q16 19 20 9L13 8 28-5 31 12 26 10Q18 26 0 31-18 26-26 10L-31 12-28-5-13 8-20 9Q-16 19-3 21Z"/>
 <path d="M-17-14H17V-9H-17Z"/></g>`,
}
export function relicPrint(relic: Relic) {
  const rays = Array.from(
    { length: 36 },
    (_, i) => `<path transform="rotate(${10 * i})" d="M0-36v-${i % 3 ? 5 : 11}"/>`,
  ).join('')
  return `<svg class="etching" viewBox="-50 -50 100 100" aria-hidden="true">
 <circle r="34" fill="var(--pigment)" opacity=".85"/>
 <g stroke-width="1.4" stroke="currentColor">${rays}</g>
 <g stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" fill="currentColor">${etchings[relic]}</g>
 </svg>`
}

// The report uses the same cap, sash, helmet and plume as the miniatures.
const skullCut = `
 <path d="M18 29H62L59 51 52 56 50 66 30 66 28 56 21 51Z" fill="var(--paper)" stroke="currentColor" stroke-width="3"/>
 <path d="M22 36L38 40 35 50 26 49 22 44ZM58 36L42 40 45 50 55 49 58 44ZM40 47L36 55H44Z"/>
 <path fill="#ec4626" d="M28 40L34 42 31 47 28 45ZM52 40L46 42 49 47 52 45Z"/>
 <path d="M33 59v7m7-7v7m7-7v7" stroke="currentColor" stroke-width="2"/>`
const crewCuts = [
  skullCut +
    `
 <path d="M15 27L19 15 30 9 49 8 60 16 63 24Z"/>
 <path fill="#247f76" d="M14 24L63 19 66 33 14 37Z" stroke="currentColor" stroke-width="3"/>
 <path d="M17 31L63 27M26 14L23 20M32 12L29 20M39 11L38 19" stroke="var(--paper)" stroke-width="2"/>
 <path d="M36 23L43 22 44 34 37 35Z" fill="#ffb739"/>`,
  skullCut +
    `
 <g fill="#d33924" stroke="currentColor" stroke-width="3">
 <path d="M21 22L4 13 9 27 19 32 9 39 2 34 6 49 23 34Z"/>
 <path d="M14 24L23 14 47 9 61 16 65 27 61 35 16 32Z"/>
 <path d="M18 47Q40 55 62 47L58 61 37 72 22 61Z"/></g>
 <path d="M21 27L57 23 27 22 42 15M25 56L51 56 36 60 48 61 38 65Z" fill="var(--paper)"/>`,
  `<path d="M6 31H74V48H6Z"/>
 <g stroke="currentColor" stroke-width="3" fill="#f9ad38">
 <circle cx="40" cy="38" r="28"/><path d="M27 16V9H53V16ZM15 61H65L61 69H19Z"/>
 <circle cx="40" cy="39" r="21" fill="var(--paper)"/></g>
 <circle cx="40" cy="39" r="17"/>
 <path d="M30 33V45M50 33V45" stroke="#ef4d22" stroke-width="5"/>
 <path d="M40 21V57M19 39H24M56 39H61" stroke="#ffc451" stroke-width="4"/>
 <path d="M20 29L24 24M60 29L56 24M22 51L27 56M58 51L53 56" stroke="currentColor" stroke-width="2"/>`,
  skullCut +
    `
 <path fill="#d93922" stroke="currentColor" stroke-width="2" d="M22 25Q3 18 5 2L18 6 15 10 23 8 29 22Z"/>
 <path d="M9 15L26 22 33 11 49 11 57 22 75 14 64 36 16 36Z"/>
 <path d="M15 22L26 29H55L68 21" stroke="#ffb639" fill="none" stroke-width="3"/>
 <path d="M39 14L47 17 48 23 44 25 43 29 36 29 35 25 31 23 32 17Z" fill="var(--paper)"/>
 <path d="M34 19h4v4h-4zm7 0h4v4h-4z"/><path d="M14 57L28 71M66 57L52 71" stroke="#d93922" stroke-width="5"/>`,
]
export function foePrint(kind: number) {
  return `<svg class="crew-cut" aria-hidden="true" viewBox="0 0 80 80">
   <circle cx="40" cy="40" r="37" fill="none" stroke="currentColor" stroke-width="2"/>
   <circle cx="40" cy="40" r="33" fill="#ddae6b" stroke="#9d5d34" stroke-dasharray="2 3" stroke-width="2"/>
   <g fill="currentColor" stroke-linejoin="round"><path d="M12 61L28 50H52L68 61Q40 90 12 61Z"/>${crewCuts[kind]}</g></svg>`
}
