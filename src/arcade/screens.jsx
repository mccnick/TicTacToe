import { useEffect, useRef, useState } from 'react'
import sunImage from '../assets/sun.jpeg'
import { DIRECTIONS, KEY_BINDINGS } from './input.js'
import { NAME_MAX_LENGTH, NAME_PATTERN, sanitizeNameInput, submitScore } from './leaderboard.js'
import { sfx } from './sound.js'
import { rememberUnlock, sanitizeCodeInput, UNLOCK_CODE, UNLOCK_HINT } from './unlock.js'

const NAME_STORAGE_KEY = 'blankeyy-arcade-name'
const BOOT_DURATION_MS = 3000
const UNLOCK_DELAY_MS = 1100

function useButtons(input, handlers) {
  const handlersRef = useRef(handlers)
  useEffect(() => {
    handlersRef.current = handlers
  })
  useEffect(() => input.subscribe((button) => handlersRef.current[button]?.()), [input])
}

function readStoredName() {
  try {
    return sanitizeNameInput(window.localStorage.getItem(NAME_STORAGE_KEY) || '')
  } catch {
    return ''
  }
}

export function BootScreen({ input, onDone }) {
  useButtons(input, { a: onDone })

  useEffect(() => {
    const timeout = window.setTimeout(onDone, BOOT_DURATION_MS)
    return () => window.clearTimeout(timeout)
  }, [onDone])

  return (
    <div className="arcade-screen-center arcade-boot" role="status">
      <svg className="arcade-boot-sun" viewBox="0 0 100 100" aria-hidden="true">
        <filter id="arcade-phosphor" colorInterpolationFilters="sRGB">
          {/* Paint the sun CRT green (#4dff7a) and turn its black background transparent. */}
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0.302  0 0 0 0 1  0 0 0 0 0.478  0.255 0.858 0.087 0 0"
          />
        </filter>
        <image href={sunImage} width="100" height="100" filter="url(#arcade-phosphor)" />
      </svg>
      <p>
        LOADING
        <span className="arcade-cursor" aria-hidden="true" />
      </p>
    </div>
  )
}

export function CodeScreen({ input, onUnlock }) {
  const [code, setCode] = useState('')
  const [status, setStatus] = useState('')
  const [failures, setFailures] = useState(0)
  const [hintShown, setHintShown] = useState(false)
  const inputRef = useRef(null)
  const granted = status === 'granted'

  function check(value) {
    if (granted) return
    if (value === UNLOCK_CODE) {
      rememberUnlock()
      sfx.milestone()
      setStatus('granted')
      return
    }
    sfx.error()
    setFailures((count) => count + 1)
    if (value.length === UNLOCK_CODE.length) {
      setStatus('denied')
      setCode('')
    }
    inputRef.current?.focus()
  }

  function showHint(show) {
    if (granted || show === hintShown) return
    sfx.move()
    setHintShown(show)
  }

  useButtons(input, { a: () => check(code), down: () => showHint(true), up: () => showHint(false) })

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true })
    return () => DIRECTIONS.forEach((button) => input.hold('code', button, false))
  }, [input])

  useEffect(() => {
    if (!granted) return undefined
    const timeout = window.setTimeout(onUnlock, UNLOCK_DELAY_MS)
    return () => window.clearTimeout(timeout)
  }, [granted, onUnlock])

  // The cabinet ignores keys typed into fields, so pass arrows on to light up the D-pad and reveal the hint.
  function forwardArrow(event, held) {
    if (!event.key.startsWith('Arrow')) return
    event.preventDefault()
    input.hold('code', KEY_BINDINGS[event.key], held)
  }

  let title = 'INSERT CODE'
  if (granted) title = 'ACCESS GRANTED'
  else if (status === 'denied') title = 'ACCESS DENIED'

  return (
    <form
      className="arcade-screen-center arcade-code"
      onSubmit={(event) => {
        event.preventDefault()
        check(code)
      }}
    >
      <p className={`arcade-title-small${status === 'denied' ? ' arcade-blink' : ''}`} role="status">
        {title}
      </p>
      <label className="arcade-name-field" onClick={() => inputRef.current?.focus()}>
        <span>CODE:</span>
        <span key={failures} className={`arcade-code-slots${failures ? ' is-shaking' : ''}`} aria-hidden="true">
          {Array.from({ length: UNLOCK_CODE.length }, (_, index) => {
            let slot = <span className="arcade-name-blanks">_</span>
            if (index < code.length) slot = code[index]
            else if (index === code.length && !granted) slot = <span className="arcade-cursor" />
            return (
              <span key={index} className="arcade-code-slot">
                {slot}
              </span>
            )
          })}
        </span>
        <input
          ref={inputRef}
          className="arcade-name-input"
          value={code}
          maxLength={UNLOCK_CODE.length}
          readOnly={granted}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="characters"
          spellCheck="false"
          aria-label="Code"
          enterKeyHint="go"
          onKeyDown={(event) => forwardArrow(event, true)}
          onKeyUp={(event) => forwardArrow(event, false)}
          onChange={(event) => {
            const next = sanitizeCodeInput(event.target.value)
            if (next !== code) sfx.type()
            setCode(next)
            setStatus('')
            if (next.length === UNLOCK_CODE.length) check(next)
          }}
        />
      </label>
      <button
        type="button"
        className={`arcade-code-hint${hintShown ? ' is-shown' : ''}`}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => showHint(!hintShown)}
      >
        {hintShown ? UNLOCK_HINT : '▼ HINT'}
      </button>
    </form>
  )
}

export function NameScreen({ input, onSubmit }) {
  const [name, setName] = useState(readStoredName)
  const [error, setError] = useState('')
  const inputRef = useRef(null)

  function submit() {
    const trimmed = name.trim()
    if (!NAME_PATTERN.test(trimmed)) {
      sfx.error()
      setError(trimmed ? 'LETTERS, NUMBERS, _ OR - ONLY' : 'ENTER A NAME TO PLAY')
      inputRef.current?.focus()
      return
    }
    try {
      window.localStorage.setItem(NAME_STORAGE_KEY, trimmed)
    } catch {
      // Remembering the name is optional.
    }
    sfx.select()
    onSubmit(trimmed)
  }

  useButtons(input, { a: submit })

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <form
      className="arcade-screen-center arcade-name"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <p className="arcade-title-small">PLAYER 1</p>
      <label className="arcade-name-field" onClick={() => inputRef.current?.focus()}>
        <span>NAME:</span>
        <span className="arcade-name-value">
          {name}
          <span className="arcade-cursor" aria-hidden="true" />
          <span className="arcade-name-blanks" aria-hidden="true">
            {'_'.repeat(Math.max(NAME_MAX_LENGTH - name.length - 1, 0))}
          </span>
        </span>
        <input
          ref={inputRef}
          className="arcade-name-input"
          value={name}
          maxLength={NAME_MAX_LENGTH}
          autoComplete="nickname"
          autoCapitalize="characters"
          spellCheck="false"
          aria-label="Player name"
          enterKeyHint="go"
          onChange={(event) => {
            const next = sanitizeNameInput(event.target.value)
            if (next !== name) sfx.type()
            setName(next)
            setError('')
          }}
        />
      </label>
      <p className="arcade-dim" role="status">
        {error || 'TYPE YOUR NAME · PRESS ENTER OR A'}
      </p>
    </form>
  )
}

export function MenuScreen({ input, games, playerName, selectedIndex, onSelectIndex, onChoose }) {
  const items = [...games.map((game) => ({ ...game, type: 'game' })), { id: 'name', title: 'CHANGE NAME', type: 'name' }]
  const listRef = useRef(null)

  function moveSelection(step) {
    sfx.move()
    onSelectIndex((current) => (current + step + items.length) % items.length)
  }

  useButtons(input, {
    up: () => moveSelection(-1),
    down: () => moveSelection(1),
    a: () => onChoose(items[selectedIndex]),
  })

  useEffect(() => {
    const list = listRef.current
    const selected = list?.children[selectedIndex]
    if (!selected) return
    const top = selected.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop
    if (top < list.scrollTop) {
      list.scrollTop = top
    } else if (top + selected.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = top + selected.offsetHeight - list.clientHeight
    }
  }, [selectedIndex])

  return (
    <div className="arcade-menu">
      <h2 className="arcade-title">BLANKEYY'S<br />ARCADE</h2>
      <p className="arcade-dim">PLAYER: {playerName}</p>
      <ul ref={listRef} className="arcade-menu-list" role="listbox" aria-label="Select a game">
        {items.map((item, index) => (
          <li
            key={item.id}
            role="option"
            aria-selected={index === selectedIndex}
            className={index === selectedIndex ? 'is-selected' : ''}
            onClick={() => {
              onSelectIndex(index)
              onChoose(item)
            }}
          >
            <span className="arcade-menu-pointer" aria-hidden="true">{index === selectedIndex ? '▶' : ' '}</span>
            <span>{item.title}</span>
          </li>
        ))}
      </ul>
      <p className="arcade-hint">▲▼ SELECT · A START</p>
    </div>
  )
}

export function GameOverScreen({ input, game, playerName, score, heading, onReplay, onMenu }) {
  const [leaderboard, setLeaderboard] = useState({ status: 'loading' })
  const [acceptingInput, setAcceptingInput] = useState(false)

  // Brief lockout so buttons mashed at the moment of death don't skip the results.
  useButtons(input, acceptingInput ? { a: onReplay, b: onMenu } : {})

  useEffect(() => {
    const timeout = window.setTimeout(() => setAcceptingInput(true), 1000)
    return () => window.clearTimeout(timeout)
  }, [])

  useEffect(() => {
    let active = true
    submitScore(game.id, playerName, score)
      .then((data) => active && setLeaderboard({ status: 'ready', ...data }))
      .catch(() => active && setLeaderboard({ status: 'error' }))
    return () => {
      active = false
    }
  }, [game.id, playerName, score])

  const playerInTop = leaderboard.entries?.some((entry) => entry.name === leaderboard.player?.name)

  return (
    <div className="arcade-gameover">
      <h2 className="arcade-title arcade-blink">{heading || 'GAME OVER'}</h2>
      <p>{playerName} · {score.toLocaleString()} PTS</p>
      <h3 className="arcade-subtitle">{game.title} HIGH SCORES</h3>
      {leaderboard.status === 'loading' && <p className="arcade-dim">SAVING SCORE<span className="arcade-cursor" /></p>}
      {leaderboard.status === 'error' && <p className="arcade-dim">LEADERBOARD OFFLINE · SCORE NOT SAVED</p>}
      {leaderboard.status === 'ready' && (
        <ol className="arcade-leaderboard">
          {leaderboard.entries.map((entry) => (
            <li key={entry.name} className={entry.name === leaderboard.player?.name ? 'is-player' : ''}>
              <span>{String(entry.rank).padStart(2, '0')}</span>
              <span>{entry.name}</span>
              <span>{entry.score.toLocaleString()}</span>
            </li>
          ))}
          {!playerInTop && leaderboard.player?.rank && (
            <li className="is-player">
              <span>{leaderboard.player.rank}</span>
              <span>{leaderboard.player.name}</span>
              <span>{leaderboard.player.score.toLocaleString()}</span>
            </li>
          )}
        </ol>
      )}
      <p className="arcade-hint">A PLAY AGAIN · B MENU</p>
    </div>
  )
}
