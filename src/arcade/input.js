export const DIRECTIONS = ['up', 'down', 'left', 'right']

// Shared input state for the keyboard, D-pad, joystick and action buttons.
export function createInputHub() {
  const listeners = new Set()
  const heldBySource = new Map()
  const axis = { x: 0, y: 0 }

  function isHeld(button) {
    for (const held of heldBySource.values()) {
      if (held.has(button)) return true
    }
    return false
  }

  return {
    axis,
    isHeld,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    press(button) {
      Array.from(listeners).forEach((listener) => listener(button))
    },
    hold(source, button, held) {
      if (!heldBySource.has(source)) heldBySource.set(source, new Set())
      const sourceHeld = heldBySource.get(source)
      if (held && !sourceHeld.has(button)) {
        sourceHeld.add(button)
        this.press(button)
      } else if (!held) {
        sourceHeld.delete(button)
      }
    },
    horizontal() {
      let x = axis.x
      if (isHeld('left')) x -= 1
      if (isHeld('right')) x += 1
      return Math.max(-1, Math.min(1, x))
    },
    releaseAll() {
      heldBySource.clear()
      axis.x = 0
      axis.y = 0
    },
  }
}

export const KEY_BINDINGS = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  W: 'up',
  s: 'down',
  S: 'down',
  a: 'left',
  A: 'left',
  d: 'right',
  D: 'right',
  ' ': 'a',
  Enter: 'a',
  z: 'a',
  Z: 'a',
  Escape: 'b',
  Backspace: 'b',
  x: 'b',
  X: 'b',
}
