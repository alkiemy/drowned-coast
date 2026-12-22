import {
  BookOpen,
  ChevronRight,
  Crosshair,
  FastForward,
  Flag,
  Focus,
  Gem,
  Heart,
  Map,
  Minus,
  Move,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shield,
  Skull,
  Sun,
  Swords,
  Volume2,
  VolumeX,
  Waves,
  X,
  Zap,
} from 'lucide'

const icons = {
  BookOpen,
  ChevronRight,
  Crosshair,
  FastForward,
  Flag,
  Focus,
  Gem,
  Heart,
  Map,
  Minus,
  Move,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shield,
  Skull,
  Sun,
  Swords,
  Volume2,
  VolumeX,
  Waves,
  X,
  Zap,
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
export const coin = `<svg class="coin" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="16" r="13.1" fill="#a05b1d" stroke="#4d321e" stroke-width="1.6"/><circle cx="15" cy="14" r="12.4" fill="#ffcb52" stroke="#ffec9b" stroke-width="1.5"/><circle cx="15" cy="14" r="9.1" fill="#da8a27" stroke="#b76b19" stroke-width="1.3"/><path fill="#ffdd63" d="M15 5l6 9-6 9-6-9z"/><path d="M15 5l-6 9 6 1z" fill="#fff4aa"/><path d="M15 23l6-9-6 1z" fill="#ffb12e"/></svg>`
export const heart = `<svg class="heart" viewBox="0 0 31 28" aria-hidden="true"><path d="M2 6L7 2h5l3.5 3L19 2h6l4 4v8L15.5 26 2 14Z" fill="#ee5346" stroke="#ff9a73" stroke-width="1.6"/><path d="M2 13L15.5 17 29 8v6L15.5 26z" fill="#bc3038"/><path d="M7 4h5l-6 8H4V7" fill="#ffb99b"/></svg>`
export const logo = `<svg class="crest" viewBox="0 0 64 68" fill="currentColor" aria-hidden="true">
<path d="M31 0h2v6l10 7H21l10-7zM23 15h18v2h-2v9h5v3H20v-3h5v-9h-2zm5 2v9h8v-9zM25 31h14l1 7-17 10zm-2 20 17-9 2 13-10-4-10 4z"/>
<path d="M19 18L2 12v2l17 6zm0 4L0 25v3l19-4zm26-4 17-6v2l-17 6zm0 4 19 3v3l-19-4zM3 54q7 0 10-3 10 11 19 3 10 8 19-3 3 3 10 3-6 4-10 2-9 9-19 2-10 7-19-2-5 2-10-2zm13 7q7 5 16 0 9 5 16 0-6 8-16 4-10 4-16-4z"/></svg>`
export const compass = `<svg id="rose" viewBox="-50 -50 100 100" fill="#f2cf85" aria-hidden="true">
<circle r="39" fill="#092234" stroke="#d6ae61" stroke-width="1.8"/><circle r="34" stroke="#a67737" fill="none"/>
${Array.from({ length: 32 }, (_, i) => `<path transform="rotate(${i * 11.25})" d="M0 -34v${i % 4 ? 3 : 6}" stroke="#ddb467" stroke-width="1.2"/>`).join('')}
${[45, 135, 225, 315].map((a) => `<path transform="rotate(${a})" d="M-4 -4L0 -26 4 -4Z" fill="#987440"/>`).join('')}
${[0, 90, 180, 270].map((a) => `<g transform="rotate(${a})"><path d="M-7 0L0 -32 7 0z" fill="${a ? '#fff2c5' : '#ff7151'}"/><path d="M0 -32L7 0H0z" fill="${a ? '#bd924f' : '#b33828'}"/></g>`).join('')}
<circle r="5" stroke="#8b592a" stroke-width="2"/><text y="-41" text-anchor="middle" font-size="14" font-weight="bold">N</text></svg>`
const turret = `
<path fill="#6b3c24" d="M21 49l38-8 21 11v13l-37 8-22-10z"/>
<path fill="#bd7340" d="M20 48l38-7 22 9-37 10z"/>
<path fill="#ebae58" d="M20 48l23 12v10L20 61z"/>
<path stroke="#62361f" d="M24 54l15 7M50 63l28-6"/>
<path fill="#333745" d="M26 45L27 29l29 8v23l-21-2z"/>
<g transform="rotate(-26 51 32)">
<path fill="#263044" d="M17 24Q9 25 13 42L22 47 32 51 77 44V17l-49-5Q21 13 17 24"/>
<path fill="#53657e" stroke="none" d="M19 28L29 17l44 4v12l-53 2z"/>
<path fill="#a1b5c0" stroke="none" d="M26 22L36 18l35 4v3z"/>
<path stroke="#82481e" stroke-width="8" d="M30 13Q18 34 30 49M49 15Q39 33 48 47"/>
<path stroke="#f2b64b" stroke-width="5" d="M30 13Q18 34 30 49M49 15Q39 33 48 47"/>
<path stroke="#ffed9f" stroke-width="3" d="M30 14l-3 7M49 16l-2 7"/>
<ellipse cx="76" cy="31" rx="12" ry="17" fill="#b16d2b"/><ellipse cx="79" cy="30" rx="11" ry="17" fill="#ffce60"/>
<ellipse cx="81" cy="30" rx="7" ry="12" fill="#111925"/><path stroke="#fff2a3" d="M72 25q2-10 9-10"/>
</g>
<path fill="#a45d2d" d="M45 60V45l6-8h9l6 6v14z"/><circle cx="55" cy="48" r="5" fill="#eaaa46"/>
<circle cx="33" cy="57" r="11" fill="#804121"/><circle cx="31" cy="56" r="10" fill="#da8f40"/><circle cx="31" cy="56" r="5" fill="#574039"/>`
const bow = `
<path d="M28 51l18-9 25 7v14L46 74l-21-11z" fill="#74432d"/><path d="M25 50l23 8 23-9-25-8z" fill="#c18042"/>
<path fill="#dda046" d="M24 54l22 9 26-11v5L46 69l-22-9z"/>
<path d="M38 52V34h20v19l-9 4z" fill="#80522b"/>
<path d="M25 18L12 56l63 2" stroke="#f0d599" fill="none"/>
<path d="M22 17l13 13 13 5-22 3-6-10z" fill="#a1baca"/>
<path d="M12 51L66 21l7 10-55 33-8-1z" fill="#bb7336"/>
<path fill="#f1b962" d="M11 50L61 19l8 5-54 34z"/>
<path d="M17 52L77 17" fill="none" stroke="#33455a" stroke-width="6"/>
<path d="M17 51L77 16" fill="none" stroke="#b9ddeb" stroke-width="2"/>
<path d="M46 32L68 37l13 10-4 15-5-15-26-8z" fill="#81a4b6"/>
<path d="M50 34L69 39l7 6" fill="none" stroke="#fff5cc"/>
<path d="M57 14L96 4 72 36l1-12-10-6z" fill="#7fa3bd"/><path d="M57 14L96 4 71 21z" fill="#e4f5ff"/>
<path d="M59 20l8 11-6 3-9-11zM26 40l8 12-6 3-9-11z" fill="#ffbe45"/>`
const rod = `
<path d="M44 17L22 7l7 14L7 23l16 6-6 15 16-6M58 19l24-15-7 14 20 5-15 7 5 12-17-4" fill="none" stroke="#58c9ff" stroke-width="4"/>
<path d="M44 17L22 7l7 14L7 23l16 6-6 15 16-6M58 19l24-15-7 14 20 5-15 7 5 12-17-4" fill="none" stroke="white" stroke-width="1.4"/>
<path d="M23 58l27-12 28 12v10l-28 8-27-8z" fill="#34526a"/>
<path d="M23 58l27-9 28 9-28 8z" fill="#7691a1"/>
<path d="M34 60l7-30h18l7 30-16 3z" fill="#153651"/>
<path d="M37 55l13 3 14-3M39 46l11 3 12-3" stroke="#63edff" stroke-width="4" fill="none"/>
<path fill="#e6a437" d="M32 40l17 5 19-5v6l-18 5-18-5zm-4-20 8 10 14 5 15-5 8-10-3 18-20 5-20-5z"/>
<path d="M50 1L36 18l14 21 14-21z" fill="#00acff" stroke="#b2fcff"/>
<path fill="#ceffff" stroke="none" d="M50 1L36 18l14 21-6-21z"/><path fill="#57f4ff" stroke="none" d="M50 1l-6 17 20 0z"/><path d="M50 39l-6-21h13z" fill="#41deff" stroke="none"/>`
export const art = [turret, bow, rod].map(
  (content) =>
    `<svg aria-hidden="true" class="art" viewBox="0 0 100 78" stroke="#151d2b" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round">${content}</svg>`,
)
