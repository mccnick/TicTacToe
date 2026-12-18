const MUTE_STORAGE_KEY = 'blankeyy-arcade-muted'

let audioContext = null
let muted = readStoredMute()

function readStoredMute() {
  try {
    return window.localStorage.getItem(MUTE_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

export function unlockAudio() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) return
  audioContext ??= new AudioContextClass()
  if (audioContext.state === 'suspended') {
    void audioContext.resume()
  }
}

export function isMuted() {
  return muted
}

export function setMuted(value) {
  muted = value
  try {
    window.localStorage.setItem(MUTE_STORAGE_KEY, value ? '1' : '0')
  } catch {
    // Storage can be unavailable in private browsing; muting still works for this visit.
  }
}

function tone({ frequency, endFrequency = frequency, duration, type = 'square', volume = 0.06, delay = 0 }) {
  if (muted || !audioContext) return
  const start = audioContext.currentTime + delay
  const oscillator = audioContext.createOscillator()
  const gain = audioContext.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, start)
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(endFrequency, 1), start + duration)
  gain.gain.setValueAtTime(volume, start)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  oscillator.connect(gain).connect(audioContext.destination)
  oscillator.start(start)
  oscillator.stop(start + duration + 0.02)
}

function noise({ duration, volume = 0.12, delay = 0 }) {
  if (muted || !audioContext) return
  const start = audioContext.currentTime + delay
  const frameCount = Math.floor(audioContext.sampleRate * duration)
  const buffer = audioContext.createBuffer(1, frameCount, audioContext.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let index = 0; index < frameCount; index += 1) {
    samples[index] = (Math.random() * 2 - 1) * (1 - index / frameCount)
  }
  const source = audioContext.createBufferSource()
  const gain = audioContext.createGain()
  source.buffer = buffer
  gain.gain.setValueAtTime(volume, start)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  source.connect(gain).connect(audioContext.destination)
  source.start(start)
}

export const sfx = {
  power() {
    tone({ frequency: 110, endFrequency: 880, duration: 0.5, type: 'sawtooth', volume: 0.05 })
    tone({ frequency: 880, duration: 0.12, delay: 0.55 })
  },
  move() {
    tone({ frequency: 520, duration: 0.05 })
  },
  select() {
    tone({ frequency: 660, duration: 0.07 })
    tone({ frequency: 990, duration: 0.1, delay: 0.07 })
  },
  back() {
    tone({ frequency: 440, endFrequency: 220, duration: 0.12 })
  },
  type() {
    tone({ frequency: 1200, duration: 0.025, volume: 0.03 })
  },
  error() {
    tone({ frequency: 140, duration: 0.18, type: 'sawtooth' })
  },
  slide() {
    tone({ frequency: 300, endFrequency: 200, duration: 0.06, type: 'triangle', volume: 0.08 })
  },
  merge(value = 4) {
    const step = Math.min(Math.log2(value), 14)
    tone({ frequency: 220 + step * 60, duration: 0.09, type: 'square', volume: 0.05 })
  },
  milestone() {
    ;[523, 659, 784, 1047].forEach((frequency, index) => {
      tone({ frequency, duration: 0.12, delay: index * 0.1 })
    })
  },
  shoot() {
    tone({ frequency: 1400, endFrequency: 300, duration: 0.09, volume: 0.035 })
  },
  explode() {
    noise({ duration: 0.3, volume: 0.1 })
  },
  hit() {
    noise({ duration: 0.6, volume: 0.18 })
    tone({ frequency: 200, endFrequency: 40, duration: 0.6, type: 'sawtooth', volume: 0.06 })
  },
  levelUp() {
    ;[392, 523, 659, 784].forEach((frequency, index) => {
      tone({ frequency, duration: 0.08, delay: index * 0.07, volume: 0.05 })
    })
  },
  rotate() {
    tone({ frequency: 760, duration: 0.04, volume: 0.035 })
  },
  lock() {
    tone({ frequency: 180, endFrequency: 120, duration: 0.07, type: 'triangle', volume: 0.09 })
  },
  lineClear(lines = 1) {
    for (let index = 0; index < lines; index += 1) {
      tone({ frequency: 523 + index * 130, duration: 0.09, delay: index * 0.06, volume: 0.05 })
    }
  },
  place() {
    tone({ frequency: 880, duration: 0.05, type: 'triangle', volume: 0.06 })
  },
  eat() {
    tone({ frequency: 520, endFrequency: 1040, duration: 0.09, volume: 0.08 })
    tone({ frequency: 1040, duration: 0.05, delay: 0.08, type: 'triangle', volume: 0.07 })
  },
  golden() {
    ;[784, 988, 1175, 1568].forEach((frequency, index) => {
      tone({ frequency, duration: 0.1, delay: index * 0.06, volume: 0.08 })
    })
    tone({ frequency: 2093, duration: 0.25, delay: 0.24, type: 'triangle', volume: 0.07 })
  },
  goldenSpawn() {
    tone({ frequency: 1568, duration: 0.06, type: 'triangle', volume: 0.06 })
    tone({ frequency: 2093, duration: 0.09, delay: 0.07, type: 'triangle', volume: 0.06 })
  },
  goldenGone() {
    tone({ frequency: 700, endFrequency: 350, duration: 0.18, type: 'triangle', volume: 0.06 })
  },
  paddle() {
    tone({ frequency: 480, duration: 0.05, volume: 0.06 })
  },
  wall() {
    tone({ frequency: 240, duration: 0.04, volume: 0.05 })
  },
  point(won = true) {
    tone({ frequency: won ? 660 : 200, endFrequency: won ? 990 : 120, duration: 0.2, volume: 0.06 })
  },
  pickup() {
    tone({ frequency: 520, endFrequency: 1040, duration: 0.12, type: 'triangle', volume: 0.08 })
  },
  nearMiss() {
    tone({ frequency: 1100, endFrequency: 1500, duration: 0.08, volume: 0.035 })
  },
  shield() {
    noise({ duration: 0.2, volume: 0.08 })
    tone({ frequency: 300, endFrequency: 600, duration: 0.2, type: 'triangle', volume: 0.07 })
  },
  gameOver() {
    ;[392, 330, 262, 196].forEach((frequency, index) => {
      tone({ frequency, duration: 0.22, delay: index * 0.2, type: 'triangle', volume: 0.09 })
    })
  },
}
