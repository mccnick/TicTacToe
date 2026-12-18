import { useEffect, useRef, useState } from 'react'
import { NAME_MAX_LENGTH, NAME_PATTERN, sanitizeNameInput, submitScore } from './leaderboard.js'
import { sfx } from './sound.js'

const NAME_STORAGE_KEY = 'blankeyy-arcade-name'
const BOOT_LINES = [
  "BLANKEYY'S ARCADE SYSTEM V1.1",
  '(C) BLANKEYY',
  'MEMORY CHECK ........ OK',
  'SOUND CHIP .......... OK',
  'CONTROLS ............ OK',
  'CREDITS ....... FREE PLAY',
]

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

export function PowerOffScreen({ onPowerOn }) {
  return (
    <div className="arcade-screen-center arcade-power-off">
      <p className="arcade-title-small">BLANKEYY'S ARCADE</p>
      <button type="button" className="arcade-power-on" onClick={onPowerOn}>
        <span className="arcade-power-icon" aria-hidden="true">⏻</span>
        POWER ON
      </button>
      <p className="arcade-dim">INSERT NO COIN · FREE PLAY</p>
    </div>
  )
}

export function BootScreen({ input, onDone }) {
  const [visibleLines, setVisibleLines] = useState(0)

  useButtons(input, { a: onDone })

  useEffect(() => {
    if (visibleLines > BOOT_LINES.length) {
      onDone()
      return undefined
    }
    const timeout = window.setTimeout(
      () => setVisibleLines((count) => count + 1),
      visibleLines === BOOT_LINES.length ? 700 : 260,
    )
    return () => window.clearTimeout(timeout)
  }, [visibleLines, onDone])

  return (
    <div className="arcade-boot">
      {BOOT_LINES.slice(0, visibleLines).map((line) => <p key={line}>{line}</p>)}
      <p>
        <span className="arcade-cursor" aria-hidden="true" />
      </p>
    </div>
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
    if (selected.offsetTop < list.scrollTop) {
      list.scrollTop = selected.offsetTop
    } else if (selected.offsetTop + selected.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = selected.offsetTop + selected.offsetHeight - list.clientHeight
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
            <span>
              {item.title}
              {item.blurb && <small>{item.blurb}</small>}
            </span>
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
