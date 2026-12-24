// Short synthesized cues. Build a single noise buffer on the first gesture,
// then filter it for cannon blasts, cable snaps, lightning and the ebb.
let context: AudioContext | undefined
let bus: GainNode
let noise: AudioBuffer
export let sound = true

export function unlockAudio() {
  if (!context && window.AudioContext) {
    context = new AudioContext()
    bus = context.createGain()
    bus.gain.value = Number(sound)
    bus.connect(context.destination)
    noise = context.createBuffer(1, context.sampleRate, context.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  if (context?.state === 'suspended') void context.resume()
}

export function toggleSound() {
  sound = !sound
  if (context) bus.gain.setTargetAtTime(Number(sound), context.currentTime, 0.006)
}

function envelope(
  ctx: AudioContext,
  source: AudioScheduledSourceNode,
  output: AudioNode,
  duration: number,
  volume: number,
  attack = 0.005,
) {
  const t = ctx.currentTime
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(volume, t + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  output.connect(gain).connect(bus)
  source.start(t)
  source.stop(t + duration)
}

export function tone(hz = 520, length = 0.11, volume = 0.043, type: OscillatorType = 'sine', bend = 0.66) {
  if (!sound || context?.state !== 'running') return
  const t = context.currentTime
  const o = context.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(hz, t)
  o.frequency.exponentialRampToValueAtTime(hz * bend, t + length)
  envelope(context, o, o, length, volume)
}

export function wash(hz: number, duration: number, volume: number, attack = 0.003) {
  if (!sound || context?.state !== 'running') return
  const source = context.createBufferSource()
  source.buffer = noise
  const filter = context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(hz, context.currentTime)
  filter.frequency.exponentialRampToValueAtTime(hz * 0.16, context.currentTime + duration)
  source.connect(filter)
  envelope(context, source, filter, duration, volume, attack)
}

export function bell(note: number) {
  tone(note, 1.36, 0.063, 'sine', 0.997)
  tone(note * 2.04, 0.81, 0.028, 'sine', 0.999)
  tone(note * 3.18, 0.32, 0.011, 'sine', 0.998)
}
