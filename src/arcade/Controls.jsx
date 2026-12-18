import { useCallback, useRef, useState, useSyncExternalStore } from 'react'
import { DIRECTIONS } from './input.js'

const JOYSTICK_TRAVEL = 24
const JOYSTICK_DEADZONE = 0.5

const arrowGlyphs = { up: '▲', down: '▼', left: '◀', right: '▶' }

function useHoldHandlers(input, source, button, disabled) {
  function release() {
    input.hold(source, button, false)
  }

  return {
    onPointerDown(event) {
      if (disabled) return
      event.preventDefault()
      event.currentTarget.setPointerCapture?.(event.pointerId)
      input.hold(source, button, true)
    },
    onPointerUp: release,
    onPointerCancel: release,
    onLostPointerCapture: release,
    onKeyDown(event) {
      if (disabled || event.repeat || (event.key !== 'Enter' && event.key !== ' ')) return
      event.preventDefault()
      event.stopPropagation()
      input.press(button)
    },
  }
}

function HoldButton({ input, source, button, className, label, children, disabled }) {
  const handlers = useHoldHandlers(input, source, button, disabled)
  const pressed = useSyncExternalStore(
    input.subscribeHeld,
    useCallback(() => input.isHeld(button), [input, button]),
  )
  return (
    <button
      type="button"
      className={`${className}${pressed && !disabled ? ' is-pressed' : ''}`}
      aria-label={label}
      disabled={disabled}
      onContextMenu={(event) => event.preventDefault()}
      {...handlers}
    >
      {children}
    </button>
  )
}

export function DPad({ input, disabled }) {
  return (
    <div className="arcade-dpad" role="group" aria-label="Directional pad">
      {DIRECTIONS.map((direction) => (
        <HoldButton
          key={direction}
          input={input}
          source="dpad"
          button={direction}
          className={`arcade-dpad-button arcade-dpad-${direction}`}
          label={direction}
          disabled={disabled}
        >
          <span aria-hidden="true">{arrowGlyphs[direction]}</span>
        </HoldButton>
      ))}
      <span className="arcade-dpad-center" aria-hidden="true" />
    </div>
  )
}

export function Joystick({ input, disabled }) {
  const baseRef = useRef(null)
  const activeDirection = useRef(null)
  const [knob, setKnob] = useState({ x: 0, y: 0, dragging: false })

  function setDirection(direction) {
    if (activeDirection.current === direction) return
    if (activeDirection.current) input.hold('joystick', activeDirection.current, false)
    activeDirection.current = direction
    if (direction) input.hold('joystick', direction, true)
  }

  function update(event) {
    const rect = baseRef.current.getBoundingClientRect()
    let dx = event.clientX - (rect.left + rect.width / 2)
    let dy = event.clientY - (rect.top + rect.height / 2)
    const distance = Math.hypot(dx, dy)
    if (distance > JOYSTICK_TRAVEL) {
      dx = (dx / distance) * JOYSTICK_TRAVEL
      dy = (dy / distance) * JOYSTICK_TRAVEL
    }
    const x = dx / JOYSTICK_TRAVEL
    const y = dy / JOYSTICK_TRAVEL
    input.axis.x = x
    input.axis.y = y
    setKnob({ x: dx, y: dy, dragging: true })

    if (Math.hypot(x, y) < JOYSTICK_DEADZONE) {
      setDirection(null)
    } else if (Math.abs(x) > Math.abs(y)) {
      setDirection(x > 0 ? 'right' : 'left')
    } else {
      setDirection(y > 0 ? 'down' : 'up')
    }
  }

  function release() {
    input.axis.x = 0
    input.axis.y = 0
    setDirection(null)
    setKnob({ x: 0, y: 0, dragging: false })
  }

  return (
    <div
      ref={baseRef}
      className={`arcade-joystick${disabled ? ' is-disabled' : ''}`}
      aria-hidden="true"
      onPointerDown={(event) => {
        if (disabled) return
        event.preventDefault()
        event.currentTarget.setPointerCapture?.(event.pointerId)
        update(event)
      }}
      onPointerMove={(event) => {
        if (knob.dragging) update(event)
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
    >
      <span className="arcade-joystick-gate" />
      <span
        className={`arcade-joystick-knob${knob.dragging ? ' is-dragging' : ''}`}
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
    </div>
  )
}

export function ActionButtons({ input, disabled }) {
  return (
    <div className="arcade-actions" role="group" aria-label="Action buttons">
      <div className="arcade-action">
        <HoldButton
          input={input}
          source="buttons"
          button="b"
          className="arcade-action-button arcade-action-b"
          label="B: back"
          disabled={disabled}
        >
          B
        </HoldButton>
        <span aria-hidden="true">BACK</span>
      </div>
      <div className="arcade-action">
        <HoldButton
          input={input}
          source="buttons"
          button="a"
          className="arcade-action-button arcade-action-a"
          label="A: select or fire"
          disabled={disabled}
        >
          A
        </HoldButton>
        <span aria-hidden="true">START / FIRE</span>
      </div>
    </div>
  )
}
