import type { Enemy, Shot } from './game.ts'
import { clamp, pi } from './island.ts'
import type { View } from './view.ts'
import type { Vector3 } from 'three'

type XY = { x: number; y: number }
type Volley = { shot: Shot; muzzle: Vector3; side: Vector3 }
const ink = '#132333'
const fire = '#ff6423'
const sun = '#ffc133'
const ice = '#37eaff'
const white = '#fffbd9'
const tau = pi * 2

// Project the flight paths into the same orthographic camera as the island.
// Ink outlines and glints keep small projectiles legible at low tide.
export class Attacks {
  private canvas = document.createElement('canvas')
  private ctx = this.canvas.getContext('2d')!
  private volleys: Volley[] = []
  private spray: { where: Enemy; time: number; scale: number }[] = []
  private size = 1
  private reduced = matchMedia('(prefers-reduced-motion: reduce)')
  constructor() {
    this.canvas.id = 'attacks'
    this.canvas.style.pointerEvents = 'none'
    this.canvas.setAttribute('aria-hidden', 'true')
    document.getElementById('world')!.after(this.canvas)
  }
  resize(w: number, h: number, ratio: number) {
    this.canvas.width = Math.round(w * ratio)
    this.canvas.height = Math.round(h * ratio)
    this.ctx.scale(ratio, ratio)
    this.ctx.lineJoin = this.ctx.lineCap = 'round'
  }
  launch(shot: Shot, muzzle: Vector3, side: Vector3) {
    this.volleys.push({ shot, muzzle, side })
  }
  splash(where: Enemy, time: number, scale: number) {
    if (!this.reduced.matches) this.spray.push({ where, time, scale })
  }
  private line(points: XY[], color: string, width: number) {
    const c = this.ctx
    c.beginPath()
    c.moveTo(points[0].x, points[0].y)
    for (let i = 1; i < points.length; i++) c.lineTo(points[i].x, points[i].y)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  private disk(p: XY, r: number, color: string | CanvasGradient) {
    const c = this.ctx
    c.beginPath()
    c.arc(p.x, p.y, r, 0, tau)
    c.fillStyle = color
    c.fill()
  }
  private glow(p: XY, radius: number, color: string) {
    const g = this.ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius)
    g.addColorStop(0, white)
    g.addColorStop(0.25, color + 'cf')
    g.addColorStop(1, color + '00')
    this.disk(p, radius, g)
  }
  private sparks(p: XY, t: number, color: string, scale = 1) {
    if (t < 0 || t >= 1) return
    const r = this.size * scale
    const c = this.ctx
    c.save()
    c.globalAlpha *= 1 - t * t
    this.glow(p, r * (0.89 - 0.42 * t), color)
    const count = this.reduced.matches ? 4 : 11
    for (let i = 0; i < count; i++) {
      const a = i * 2.4
      const d = r * (0.46 + (i % 4) * 0.18) * (0.26 + 1.13 * t)
      const at = (l: number) => ({
        x: p.x + Math.sin(a) * l,
        y: p.y + Math.cos(a) * l * 0.85 + r * t * t * 0.48,
      })
      this.line([at(d * 0.42), at(d)], color, Math.max(1, r * 0.09 * (1 - t)))
      this.line([at(d * 0.55), at(d * 0.88)], white, Math.max(0.7, r * 0.045 * (1 - t)))
    }
    c.restore()
  }
  private wave(p: XY, t: number, r: number, color: string) {
    if (t < 0 || t >= 1) return
    const c = this.ctx
    const radius = r * (1 - (1 - t) ** 3)
    c.save()
    c.globalAlpha *= 1 - t
    c.beginPath()
    c.ellipse(p.x, p.y, radius, radius * 0.617, 0, 0, tau)
    c.fillStyle = color + '36'
    c.fill()
    c.strokeStyle = color
    c.lineWidth = this.size * 0.12
    c.stroke()
    c.lineWidth *= 0.36
    c.strokeStyle = white
    c.stroke()
    c.restore()
  }
  private cannon(view: View, { shot, muzzle, side }: Volley, aim: Vector3, age: number) {
    const t = clamp(age / shot.flight)
    const size = this.size
    const lift = shot.path === 'Bombard' ? 2.12 : shot.path === 'Hullbreaker' ? 0.44 : 1.04
    const at = (f: number) => {
      const curve = 4 * f * (1 - f)
      const point = muzzle
        .clone()
        .lerp(aim, f)
        .addScaledVector(side, shot.barrel * curve * 0.68)
      point.y += curve * (lift + Math.abs(shot.barrel) * 0.28)
      return view.project(point)
    }
    if (shot.barrel === 0) {
      if (!this.reduced.matches && age < 0.34) {
        const c = this.ctx
        const f = age / 0.34
        const origin = at(0)
        c.save()
        c.globalAlpha = 0.53 * Math.sin(pi * f)
        for (let i = 0; i < 4; i++) {
          this.disk(
            { x: origin.x + size * f * (i - 1.4) * 0.186, y: origin.y - size * f * (0.32 + 0.185 * (i % 2)) },
            size * (0.07 + 0.123 * f),
            i % 2 ? '#ffdfaf' : '#eecfb4',
          )
        }
        c.restore()
      }
      this.sparks(at(0), age / 0.21, fire, 0.64)
    }
    if (t < 1) {
      const p = at(t)
      let last = p
      for (let i = 1; i <= 9; i++) {
        const tail = at(Math.max(0, t - i * 0.047))
        this.line([last, tail], i < 4 ? sun : '#ff5d1fb0', size * (10 - i) * 0.022)
        this.line([last, tail], white, size * (10 - i) * 0.008)
        last = tail
      }
      const radius = size * (shot.path === 'Hullbreaker' ? 0.173 : 0.132)
      this.glow(p, radius * 2.8, shot.charged ? sun : fire)
      this.disk(p, radius * 1.18, white)
      this.disk(p, radius, ink)
      this.disk({ x: p.x - radius * 0.28, y: p.y - radius * 0.36 }, radius * 0.3, white)
    } else {
      const elapsed = age - shot.flight
      const p = at(1)
      const ground = view.project(aim.clone().setY(aim.y - 0.37))
      this.wave(ground, elapsed / 0.42, view.scale * shot.radius, fire)
      this.sparks(p, elapsed / 0.38, shot.charged ? sun : fire, shot.barrel ? 0.64 : 1.04)
      if (!this.reduced.matches && !shot.barrel) {
        const c = this.ctx
        const t = clamp(elapsed / 0.52)
        c.save()
        c.globalAlpha = 0.48 * Math.sin(t * pi)
        for (let i = 0; i < 5; i++) {
          const x = p.x + size * (i - 2) * t * 0.37,
            y = p.y - size * t * (0.78 + 0.44 * (i % 2))
          this.disk({ x, y }, size * (0.1 + 0.18 * t), i % 2 ? '#665650' : '#fff1ce')
        }
        c.restore()
      }
    }
  }
  private harpoon(a: XY, b: XY, shot: Shot, age: number) {
    const t = clamp(age / shot.flight)
    const angle = Math.atan2(b.y - a.y, b.x - a.x)
    const p = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
    const size = this.size
    const point = (x: number, y: number) => ({
      x: p.x + size * (x * Math.cos(angle) - y * Math.sin(angle)),
      y: p.y + size * (y * Math.cos(angle) + x * Math.sin(angle)),
    })
    const c = this.ctx
    const tint = shot.charged ? sun : '#69ffe0'
    const since = age - shot.flight
    if (since < 0.115) {
      c.save()
      c.globalAlpha = clamp(1 - since / 0.115)
      const mid = { x: (a.x + p.x) * 0.5, y: (a.y + p.y) * 0.5 + size * 0.18 * Math.sin(t * pi) }
      this.line([a, mid, p], ink, size * 0.09)
      this.line([a, mid, p], tint, size * 0.038)
      if (shot.path === 'Keelhaul') {
        const flukes = [
          point(-0.222, 0.231),
          point(-0.482, 0.162),
          point(-0.562, 0),
          point(-0.482, -0.162),
          point(-0.222, -0.231),
        ]
        this.line(flukes, ink, size * 0.119)
        this.line(flukes, sun, size * 0.058)
      }
      this.line([point(-0.72, 0), p], white, size * 0.053)
      const tip = shot.path === 'Keelhaul' ? 0.205 : 0.145
      const head = [p, point(-0.43, tip), point(-0.32, 0), point(-0.43, -tip), p]
      this.line(head, ink, size * 0.07)
      c.fillStyle = tint
      c.fill()
      this.line([p, point(-0.34, 0)], white, size * 0.04)
      c.restore()
    }
    this.sparks(b, since / 0.26, tint, shot.charged ? 0.86 : 0.55)
  }
  private storm(from: XY, targets: XY[], shot: Shot, age: number, scale: number) {
    const c = this.ctx
    const color = shot.charged ? '#ffcd45' : ice
    for (const [j, b] of targets.entries()) {
      const a = j ? targets[shot.radius ? 0 : j - 1] : from
      const time = age - Math.min(j, 6) * 0.017
      if (time < 0) continue
      const t = clamp(time / 0.34)
      const width = this.size * (shot.charged ? 0.11 : 0.084)
      if (t < 1) {
        const points = [a]
        const dx = b.x - a.x,
          dy = b.y - a.y
        const length = Math.hypot(dx, dy) || 1
        const steps = clamp(Math.round((length / this.size) * 5), 4, 18)
        const flicker = this.reduced.matches ? 0 : Math.floor(time * 23)
        for (let i = 1; i < steps; i++) {
          const noise = Math.sin(i * 17.6 + j * 3 + flicker * 23)
          const offset = ((noise * 0.16 + (i % 2 ? 0.09 : -0.09)) * this.size) / length
          points.push({ x: a.x + (dx * i) / steps - dy * offset, y: a.y + (dy * i) / steps + dx * offset })
        }
        points.push(b)
        c.save()
        c.globalAlpha = (1 - t * t) * 0.36
        this.line(points, '#1f4ec8', width * 3.3)
        c.globalAlpha = 1 - t * t
        if (!this.reduced.matches && !j && steps >= 7) {
          const base = points[Math.floor(steps * 0.46)]
          const fork = [
            base,
            { x: base.x + dx * 0.124 + dy * 0.112, y: base.y + dy * 0.124 - dx * 0.112 },
            { x: base.x + dx * 0.181 + dy * 0.071, y: base.y + dy * 0.181 - dx * 0.071 },
            { x: base.x + dx * 0.257 + dy * 0.216, y: base.y + dy * 0.257 - dx * 0.216 },
          ]
          this.line(fork, color, width * 0.66)
          this.line(fork, white, width * 0.25)
        }
        this.line(points, color, width * 1.5)
        this.line(points, '#ffffff', width * 0.57)
        c.restore()
      }
      this.sparks(b, time / 0.32, ice, 0.6)
    }
    if (shot.radius) {
      this.wave(targets[0], age / 0.53, scale * shot.radius, color)
      this.wave(targets[0], (age - 0.095) / 0.42, scale * shot.radius * 0.76, ice)
    }
  }
  draw(view: View, now: number) {
    if (!this.volleys.length && !this.spray.length) return
    this.ctx.clearRect(0, 0, view.width, view.height)
    this.size = clamp(view.scale, 31, 92)
    this.spray = this.spray.filter(({ where, time, scale }) => {
      const t = (now - time) / 0.45
      if (t >= 1) return false
      const center = view.project(view.pointAt(where, 0.12))
      const r = this.size * scale
      this.wave(center, t, r * 0.51, '#76e9dd')
      for (let i = 0; i < 7; i++) {
        const x = center.x + r * (i - 3) * 0.176 * t
        const y = center.y - r * 4 * t * (1 - t) * (0.35 + 0.11 * ((i * 5) % 4))
        this.disk({ x, y }, r * 0.077 * (1 - t), i % 2 ? white : '#7fe8ed')
      }
      return true
    })
    this.volleys = this.volleys.filter((volley) => {
      const { shot, muzzle } = volley
      const age = now - shot.fired
      if (age > shot.flight + 0.54) return false
      const aim = view.pointAt(shot.targets[0], 0.43)
      if (shot.kind === 0) this.cannon(view, volley, aim, age)
      else if (shot.kind === 1) this.harpoon(view.project(muzzle), view.project(aim), shot, age)
      else
        this.storm(
          view.project(muzzle),
          shot.targets.map((p) => view.project(view.pointAt(p, 0.49))),
          shot,
          age,
          view.scale,
        )
      return true
    })
  }
}
