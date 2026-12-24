import {
  Anchor,
  Anvil,
  BookOpen,
  ChevronDown,
  ChevronRight,
  CloudFog,
  CloudLightning,
  Coins,
  Crosshair,
  FastForward,
  Flag,
  Flame,
  Focus,
  Gem,
  Hammer,
  Heart,
  HeartPulse,
  Map,
  Minus,
  Pause,
  Plus,
  RotateCcw,
  Shield,
  Sparkles,
  Sun,
  Telescope,
  Volume2,
  VolumeX,
  Waves,
  X,
} from 'lucide'

const icons = {
  Anchor,
  Anvil,
  BookOpen,
  ChevronDown,
  ChevronRight,
  CloudFog,
  CloudLightning,
  Coins,
  Crosshair,
  FastForward,
  Flag,
  Flame,
  Focus,
  Gem,
  Hammer,
  Heart,
  HeartPulse,
  Map,
  Minus,
  Pause,
  Plus,
  RotateCcw,
  Shield,
  Sparkles,
  Sun,
  Telescope,
  Volume2,
  VolumeX,
  Waves,
  X,
}
export function icon(name: keyof typeof icons) {
  return `<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round">${icons[
    name
  ]
    .map(
      ([el, attrs]) =>
        `<${el} ${Object.entries(attrs)
          .map(([k, v]) => `${k}="${v}"`)
          .join(' ')}/>`,
    )
    .join('')}</svg>`
}

// Three ink colours and the paper showing through. All the instruments use
// the same palette as the emblems printed on the tower tickets.
const ink = '#102932'
const paper = '#fff0cb'
const red = '#f15037'
const gold = '#ffbc42'
const teal = '#54dbcb'
const repeat = (n: number, render: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => render(i)).join('')
function stamp(name: string, viewBox: string, body: string) {
  return `<svg aria-hidden="true" class="${name}" viewBox="${viewBox}" fill="currentColor" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`
}
export const coin = stamp(
  'coin',
  '0 0 28 28',
  `
  <circle cx="14" cy="15" r="12" fill="#a65422" stroke="${ink}" stroke-width="2"/>
  <circle cx="14" cy="13" r="11.6" fill="${gold}" stroke="#ffe397" stroke-width="1.3"/>
  <circle cx="14" cy="13" r="9" fill="none" stroke="#b25d21" stroke-width="1.2"/>
  <path fill="#743b1b" d="M14 5l2.1 6 5.9 2-5.9 2-2.1 6-2.1-6L6 13l5.9-2z"/>
  <path fill="#fff1a0" d="M4 13A10 10 0 0 1 16 3Q6 7 4 13"/>
`,
)
export const heart = stamp(
  'heart',
  '0 0 30 28',
  `
 <path d="M15 26C-12 9 7 -5 15 6 24 -5 42 9 15 26Z" fill="${red}" stroke="${ink}" stroke-width="2.6"/>
 <path d="M15 24Q26 16 27 9L21 15l-1-2-5 7-5-2z" fill="#b12b2a"/>
 <path d="M6 11Q6 6 11 7" fill="none" stroke="${paper}" stroke-width="2.2"/>
`,
)
export const skull = stamp(
  'skull',
  '0 0 36 32',
  `
 <path d="M3 26l29-18M4 7l28 19" stroke="currentColor" stroke-width="3"/>
 <path d="M11 22C-2 -2 37-5 25 22l-2 1v5h-3v-4h-1v4h-3v-4h-1v4h-3v-5z" stroke="${ink}" stroke-width="2"/>
 <path d="M10 12l7 3q-1 5-5 3zm16 0-7 3q1 5 5 3zm-8 5-2 5h4Z" fill="${ink}"/>`,
)
export const landingFlag = stamp(
  'landing-flag',
  '0 0 54 62',
  `
 <path stroke="${ink}" stroke-width="5" d="M9 6L14 57"/>
 <path stroke="#ffdfa4" stroke-width="2.8" d="M9 6L14 57"/>
 <circle cx="9" cy="5" r="3.8" fill="${gold}" stroke="${ink}" stroke-width="1.8"/>
 <path d="M10 11Q20 3 34 7l17 1-9 14 9 12q-13-3-20 1-9 0-18 5Z" fill="#ee422c" stroke="${ink}" stroke-width="2.5"/>
 <g transform="translate(14 8) scale(.77)" fill="${paper}">${skull.replace('viewBox=', 'width="36" height="32" viewBox=')}</g>
 <path d="M6 49l8 3 8-4-8 13z" fill="${gold}" stroke="${ink}" stroke-width="1.7"/>`,
)

export const tideClock = stamp(
  'tide-clock',
  '-46 -46 92 92',
  `
 <defs><clipPath id="glass"><circle r="32"/></clipPath></defs>
 <circle r="43" fill="${ink}" stroke="#041b28" stroke-width="3"/>
 <circle r="41" fill="none" stroke="#f5d497" stroke-width="2.5"/>
 <circle r="38" fill="#0b202e" stroke="#9e773b"/>
 <circle r="33" fill="#133b46" stroke="#dfc08c"/>
 <g clip-path="url(#glass)">
  <circle cy="-12" r="12.4" fill="${gold}"/>
  ${repeat(13, (i) => `<path d="M0 -27v-${i % 2 ? 3 : 7}" transform="rotate(${(i - 6) * 14} 0 -12)" stroke="#ffcd75" stroke-width="1.2"/>`)}
  <g id="waterline">
    <path d="M-40 1Q-27 -5 -15 0T10 1T40-2V70H-40Z" fill="#25b2ab"/>
    <path d="M-40 7Q-26 3 -17 7T7 7T40 5V70H-40Z" fill="#086773"/>
    <path d="M-40 2Q-18 6 -12-4 -2-18 8-10 0-11 2-6q5 6 13 2 8-3 20 0L35 0Q24-2 13 1 1 5-5-2q-6 13-35 7Z" fill="${paper}"/>
    <path d="M-32 14Q-24 18 -13 11T10 10T34 11M-16 20Q-8 15 1 18T17 18M-8 26H5" stroke="${teal}" stroke-width="2.4" fill="none"/>
  </g>
 </g>
 ${repeat(30, (i) => `<path transform="rotate(${12 * i})" d="M0 -35v-3" stroke="${paper}" stroke-width=".95"/>`)}
 <path d="M-32 0h5m54 0h5" stroke="${paper}" stroke-width="2"/>
`,
)

export const compass = stamp(
  'bezel',
  '-58 -58 116 116',
  `
 <circle r="53" fill="#0a202b" stroke="#091a24" stroke-width="4"/>
 <circle r="52" stroke="#bd8a52" stroke-width="3" fill="none"/>
 <circle r="53" stroke="#ffe3a7" stroke-width="1.2" fill="none"/>
 <circle r="48" fill="#0a303a" stroke="#ffe3a7" stroke-width="1.2"/>
 <g id="rose">
 ${repeat(60, (i) => `<path d="M0 -47v${i % 5 ? 3 : 6}" stroke="${paper}" stroke-width="${i % 5 ? 0.78 : 1.8}" transform="rotate(${i * 6})"/>`)}
 <circle r="27" fill="none" stroke="#51807a" stroke-dasharray="1.5 2"/>
 ${repeat(8, (i) => `<g transform="rotate(${45 * i}) scale(${i % 2 ? 0.62 : 1})"><path d="M-6 0L0 -30 6 0Z" fill="${!i ? red : paper}"/><path d="M0 -30L6 0H0Z" fill="${!i ? '#bb3926' : '#b69b66'}"/></g>`)}
 ${['N', 'E', 'S', 'W'].map((label, i) => `<text x="${[0, 36, 0, -36][i]}" y="${[-31, 4, 40, 4][i]}" font-family="Barlow Condensed" font-size="12" font-weight="800" fill="${i ? paper : '#ff7055'}" text-anchor="middle">${label}</text>`).join('')}
 <g id="bearings"></g>
 <g id="sweep">${repeat(2, (i) => `<g transform="rotate(${i * 180})"><path d="M0 0L41 -11Q44 0 41 11z" fill="#ffcf57" opacity=".54"/><path d="M0 0L46 0" stroke="#fff1aa" stroke-width="1.9"/></g>`)}</g>
 </g>
 <circle r="6" fill="${gold}" stroke="${ink}" stroke-width="2"/>
 <circle r="2" fill="${ink}"/>`,
)

// Each ticket has a different coloured sunrise behind the woodcut.
const cannon = `
 <path d="M12 65L27 50l51 4 11 10-4 5H21z" fill="${ink}"/>
 <g transform="rotate(-27 50 33)">
 <path d="M18 18Q-2 34 18 51h18l40-5 4 2h10V20H78v2l-42-4z" fill="${ink}"/>
 <path d="M11 30q3-9 11-9h18l35 4v5l-35-2H21zM13 40q5 7 12 7h7L21 45Z" fill="${paper}"/>
 <path d="M20 23l51 4M55 36h20M55 39h20M57 42h16" stroke="${paper}" stroke-width=".9"/>
 <path d="M29 18q-8 17 0 33m17-32q-8 15 0 31m29-27q-3 11 0 24" fill="none" stroke="${paper}" stroke-width="2.6"/>
 <path d="M31 18q-8 17 0 33m17-32q-8 15 0 31" fill="none" stroke="${ink}" stroke-width="1.6"/>
 <ellipse cx="87" cy="34" rx="7.5" ry="15" fill="${paper}" stroke="${ink}" stroke-width="3"/>
 <ellipse cx="88" cy="34" rx="5" ry="11"/>
 </g>
 <path d="M34 63l8-21 7-6h10l6 9v17z" stroke="${paper}" stroke-width="2"/>
 <circle cx="53" cy="45" r="5" fill="${paper}"/><circle cx="53" cy="45" r="2"/>
 <path d="M51 55h27m-27 3h23m-43 4h48" stroke="${paper}" stroke-width="1.6"/>
 <circle cx="31" cy="57" r="15" stroke="${paper}" stroke-width="1.8"/><circle cx="31" cy="57" r="11" stroke="${paper}" stroke-width="2"/>
 ${repeat(4, (i) => `<path d="M31 48v18" transform="rotate(${i * 45} 31 57)" stroke="${paper}" stroke-width="2"/>`)}
 <circle cx="31" cy="57" r="4" stroke="${paper}" stroke-width="1.8"/>
 <path d="M66 70a7 7 0 0114 0m-2 0a6 6 0 0112 0M73 61a6 6 0 0112 0" stroke="${paper}" stroke-width="1.4"/>`
const harpoon = `
 <path d="M29 67l6-10 8-3 5-19 9-2 4 20 9 5 6 9z" stroke="${paper}" stroke-width="1.8"/>
 <path d="M47 57l4-16m2 15l1-9M37 59h29m-33 4h37" stroke="${paper}" stroke-width="2"/>
 <path d="M29 13L12 55l68 1" fill="none" stroke-width="2.2" stroke="${ink}"/>
 <path d="M63 32L19 66 7 62l1-8 48-32Z" stroke="${paper}" stroke-width="2"/>
 <path d="M13 56L61 24 65 29 15 61Z" fill="${paper}"/>
 <path d="M24 59L79 19M22 54l38-27" fill="none" stroke="${ink}" stroke-width="2"/>
 <path d="M19 49L68 16l-6-5L97 2 77 32l-1-10-53 34z" stroke="${ink}" stroke-width="1.8"/>
 <path d="M28 46L76 15l-7-3 24-8-15 14-2-2z" fill="${paper}"/>
 <path d="M21 6L31 9q6 12 22 12l18 7Q92 38 79 66L73 60Q79 38 48 37 20 32 21 6Z" stroke="${paper}" stroke-width="2"/>
 <path d="M26 11Q31 29 53 29T80 54M65 37l7-7M33 20l-6 5" stroke="${paper}" stroke-width="1.7" fill="none"/>
 <circle cx="52" cy="29" r="5" stroke="${paper}" stroke-width="2"/>
 <path d="M32 40l8 12m-12-9 8 12" stroke="${paper}" stroke-width="2"/>`
const storm = `
 <path d="M35 10L16 4l8 14L4 17l14 14-8 4 14 10-8-11 8-2L13 22l17 1-6-12zm31-2 18-5-4 13 17-3-13 16 7 4-16 13 8-13-6-2 10-12-14 4 4-13Z"/>
 <path d="M19 68l6-10 9-4 4-22h24l5 22 9 5 5 9z" stroke="${paper}" stroke-width="2"/>
 <path d="M32 56l18 4 17-4M41 38l-2 15m20-15 2 15M29 61l21 4 22-4" stroke="${paper}" stroke-width="2" fill="none"/>
 ${repeat(3, (i) => `<path d="M36 ${38 + i * 6}l14 4 15-4" stroke="${paper}" stroke-width="2" fill="none"/>`)}
 <path d="M25 19l11 7 14 2 15-2 11-7-6 14-20 6-20-6Z" stroke="${paper}" stroke-width="2"/>
 <path d="M50 0L34 17l16 18 16-18Z" fill="${ink}" stroke="${paper}" stroke-width="2"/>
 <path d="M50 3L39 16l11 13-4-13zm3 3 8 11-9 11 3-11z" fill="${paper}"/>`
export const art = [cannon, harpoon, storm].map((drawing, i) =>
  stamp(
    'art',
    '0 0 100 76',
    `
 <g fill="${['#ef6842', '#38b7b4', '#eeb22f'][i]}">
 <circle cx="50" cy="40" r="29"/>
 ${repeat(36, (j) => `<path d="M49 9l1 -${j % 3 ? 4 : 8} 1 ${j % 3 ? 4 : 8}z" transform="rotate(${10 * j} 50 40)"/>`)}
 </g>
 <g stroke="${paper}" stroke-width="1.1">${repeat(7, (j) => `<path d="M18 ${38 + j * 4}h64"/>`)}</g>
 <g fill="${ink}">${drawing}<path d="M3 68l30-2 56 1 10 3-33 1 9 2-42 1 6-2z"/></g>`,
  ),
)

// The six arsenal prints double as the emblems on upgraded towers' inspection slips.
const hook = `<path d="M-35 3L13 3 8 11 39 0 8-11 13-3 -35-3Z" stroke="${paper}" stroke-width="1.7"/>
<path d="M-28-1H22L16-5 33 0H-28Z" fill="${paper}"/>`
const bolt = `<path d="M-4-26H13L2-5H11L-12 27-4 4H-13Z" stroke="${paper}" stroke-width="1.6"/>`
const ball = `<circle r="9" stroke="${paper}" stroke-width="1.6"/><path d="M-6-1Q-5-7 1-6L-2-4Z" fill="${paper}"/>`
export const arsenal = [
  [
    `<path d="M-45 13Q-8-51 29-9M-45 13Q-8-34 13-3M-45 13Q-16-15-5 0" fill="none" stroke="${ink}" stroke-width="2.3"/>
    ${repeat(3, (i) => `<g transform="translate(${i * 18 - 6} ${1 - i * 5})">${ball}</g>`)}
    <path d="M-19 16L-30 5 -13 11 -15 2 -1 14 6 7 18 13 39 1 33 13 47 10 37 21H-35L-43 13Z"/>`,
    `<g transform="rotate(-28)"><path d="M-47-1L8-14V14L-39 6H-13Z"/>
    <path d="M-36 0L12-10V-4ZM-27 4H16V8Z" fill="${paper}"/>
    <g transform="translate(16) scale(1.75)">${ball}</g>
    <path d="M33-5L42-15 38-4 49 0 37 4 42 17 32 6Z"/></g>`,
  ],
  [
    `<g transform="rotate(-34) translate(0 -10)">${hook}</g><g transform="rotate(-34) translate(0 10)">${hook}</g>`,
    `<g transform="rotate(18)" stroke="${paper}" stroke-width="1.8">
    <path d="M-4-9H4V15Q19 14 22 4L14 5 27-8 33 11 27 7Q24 20 0 27Q-22 21-27 8L-33 12-28-8-14 5-22 4Q-17 15-4 15Z"/>
    <circle cy="-20" r="8"/><circle cy="-20" r="3" fill="${paper}"/><path d="M-18-14H18V-6H-18Z"/></g>`,
  ],
  [
    `<path d="M-40 8L-26-11 -22-5 -9-13 M10 10L25-4 28 1 42-16" stroke="${ink}" fill="none" stroke-width="4"/>
    ${repeat(4, (i) => `<g transform="translate(${[-40, -25, 26, 40][i]} ${[8, -11, -4, -16][i]}) scale(.68)">${ball}</g>`)}${bolt}`,
    `<g stroke="${ink}" stroke-width="4" fill="none">
    <ellipse cy="10" rx="42" ry="14"/><ellipse cy="10" rx="29" ry="9"/><ellipse cy="10" rx="14" ry="4"/></g>
    <g transform="translate(3 -8) scale(.83)">${bolt}</g><path d="M-24 -3L-37-19-29-16-30-25-20-10-27-13ZM20-7L35-24 33-16 42-19 27-7 30-13Z"/>`,
  ],
].map((row, kind) =>
  row.map((print) =>
    stamp(
      'art arsenal',
      '-55 -35 110 70',
      `
  <g fill="${[red, teal, gold][kind]}">
    <circle r="26" opacity=".86"/>
    ${repeat(32, (j) => `<path transform="rotate(${11.25 * j})" d="M-1-27L0-${j % 2 ? 30 : 34} 1-27Z"/>`)}
  </g>
  <g stroke="${ink}" opacity=".45" stroke-width="1.1">
    ${repeat(5, (j) => `<path d="M${j * 4 - 48} ${14 + j * 3}h${96 - j * 8}"/>`)}
  </g>
  <g fill="${ink}">${print}</g>
`,
    ),
  ),
)
