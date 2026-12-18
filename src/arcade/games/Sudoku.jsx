import { useEffect, useRef, useState } from 'react'
import { sfx } from '../sound.js'
import { DIFFICULTIES, fetchPuzzle, findConflicts, generatePuzzle, isSolved } from './sudokuPuzzles.js'

const SOLVED_DELAY_MS = 1800

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60)
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

function scoreFor(difficulty, seconds) {
  return difficulty.base + Math.max(0, difficulty.parSeconds - seconds) * 2
}

function isTypingTarget(target) {
  return target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
}

function DifficultySelect({ input, onChoose }) {
  const [selected, setSelected] = useState(0)
  const selectedRef = useRef(selected)

  useEffect(() => {
    selectedRef.current = selected
  }, [selected])

  useEffect(() => input.subscribe((button) => {
    if (button === 'up' || button === 'down') {
      sfx.move()
      setSelected((current) => (current + (button === 'up' ? -1 : 1) + DIFFICULTIES.length) % DIFFICULTIES.length)
    } else if (button === 'a') {
      onChoose(DIFFICULTIES[selectedRef.current])
    }
  }), [input, onChoose])

  return (
    <div className="arcade-screen-center sudoku-difficulty">
      <h2 className="arcade-title">SUDOKU</h2>
      <p className="arcade-dim">SELECT DIFFICULTY</p>
      <ul className="arcade-menu-list" role="listbox" aria-label="Sudoku difficulty">
        {DIFFICULTIES.map((difficulty, index) => (
          <li
            key={difficulty.id}
            role="option"
            aria-selected={index === selected}
            className={index === selected ? 'is-selected' : ''}
            onClick={() => onChoose(difficulty)}
          >
            <span className="arcade-menu-pointer" aria-hidden="true">{index === selected ? '▶' : ' '}</span>
            <span>
              {difficulty.label}
              <small>{difficulty.blanks} BLANKS · {difficulty.base.toLocaleString()}+ PTS</small>
            </span>
          </li>
        ))}
      </ul>
      <p className="arcade-hint">▲▼ SELECT · A START · B MENU</p>
    </div>
  )
}

function SudokuBoard({ input, difficulty, puzzle, source, onGameOver }) {
  const [values, setValues] = useState(puzzle)
  const [cursor, setCursor] = useState(() => Math.max(puzzle.indexOf(0), 0))
  const [seconds, setSeconds] = useState(0)
  const [solved, setSolved] = useState(false)
  const stateRef = useRef({ values, cursor, solved })
  const placeRef = useRef(null)
  const conflicts = findConflicts(values)

  useEffect(() => {
    stateRef.current = { values, cursor, solved }
  }, [values, cursor, solved])

  useEffect(() => {
    if (solved) return undefined
    const interval = window.setInterval(() => setSeconds((current) => current + 1), 1000)
    return () => window.clearInterval(interval)
  }, [solved])

  useEffect(() => {
    if (!solved) return undefined
    const timeout = window.setTimeout(() => onGameOver(scoreFor(difficulty, seconds), 'PUZZLE SOLVED'), SOLVED_DELAY_MS)
    return () => window.clearTimeout(timeout)
  }, [solved, difficulty, seconds, onGameOver])

  useEffect(() => {
    function place(value, index = stateRef.current.cursor) {
      const current = stateRef.current
      if (current.solved || puzzle[index]) {
        if (!current.solved) sfx.error()
        return
      }
      const next = [...current.values]
      next[index] = value
      stateRef.current = { ...current, values: next }
      setValues(next)
      if (isSolved(next)) {
        stateRef.current.solved = true
        setSolved(true)
        sfx.milestone()
      } else if (value && findConflicts(next).has(index)) {
        sfx.error()
      } else {
        sfx.place()
      }
    }

    function moveCursor(button) {
      const { cursor: index } = stateRef.current
      const row = Math.floor(index / 9)
      const column = index % 9
      const next = {
        up: ((row + 8) % 9) * 9 + column,
        down: ((row + 1) % 9) * 9 + column,
        left: row * 9 + ((column + 8) % 9),
        right: row * 9 + ((column + 1) % 9),
      }[button]
      stateRef.current.cursor = next
      setCursor(next)
      sfx.move()
    }

    const unsubscribe = input.subscribe((button) => {
      if (stateRef.current.solved) return
      if (button === 'a') {
        const { values: current, cursor: index } = stateRef.current
        place((current[index] + 1) % 10)
      } else if (button !== 'b') {
        moveCursor(button)
      }
    })

    function onKeyDown(event) {
      if (event.metaKey || event.ctrlKey || event.altKey || isTypingTarget(event.target)) return
      if (/^[1-9]$/.test(event.key)) {
        event.preventDefault()
        place(Number(event.key))
      } else if (event.key === '0' || event.key === 'Delete' || event.key === '.') {
        event.preventDefault()
        place(0)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    placeRef.current = place

    return () => {
      unsubscribe()
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [input, puzzle])

  function selectCell(index) {
    if (solved) return
    stateRef.current.cursor = index
    setCursor(index)
  }

  const cursorValue = values[cursor]
  const filledCount = values.filter(Boolean).length

  return (
    <div className="sudoku">
      <div className="arcade-hud">
        <span>{difficulty.label}</span>
        <span>{formatTime(seconds)}</span>
        <span>{filledCount}/81</span>
      </div>
      <div className="sudoku-grid" role="grid" aria-label="Sudoku board">
        {values.map((value, index) => {
          const classes = ['sudoku-cell']
          if (puzzle[index]) classes.push('is-given')
          if (index === cursor) classes.push('is-cursor')
          else if (value && value === cursorValue) classes.push('is-same')
          if (conflicts.has(index)) classes.push('is-conflict')
          if (index % 9 === 2 || index % 9 === 5) classes.push('box-right')
          if (Math.floor(index / 9) === 2 || Math.floor(index / 9) === 5) classes.push('box-bottom')
          return (
            <div
              key={index}
              role="gridcell"
              aria-selected={index === cursor}
              className={classes.join(' ')}
              onPointerDown={(event) => {
                event.preventDefault()
                selectCell(index)
              }}
            >
              {value || ''}
            </div>
          )
        })}
      </div>
      <div className="sudoku-pad" aria-label="Number pad">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((digit) => (
          <button
            key={digit}
            type="button"
            className="sudoku-pad-button"
            aria-label={digit ? `Place ${digit}` : 'Erase'}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => placeRef.current?.(digit)}
          >
            {digit || '✕'}
          </button>
        ))}
      </div>
      <p className="arcade-hint">
        {solved
          ? <span className="arcade-blink">SOLVED IN {formatTime(seconds)}!</span>
          : `1-9 / A FILL · 0 ERASE · ${source === 'api' ? 'DOSUKU API' : 'OFFLINE PUZZLE'}`}
      </p>
    </div>
  )
}

function Sudoku({ input, onGameOver }) {
  const [difficulty, setDifficulty] = useState(null)
  const [board, setBoard] = useState(null)

  useEffect(() => {
    if (!difficulty) return undefined
    const controller = new AbortController()
    fetchPuzzle(difficulty.id, controller.signal)
      .catch(() => generatePuzzle(difficulty.id))
      .then((result) => {
        if (!controller.signal.aborted) setBoard(result)
      })
    return () => controller.abort()
  }, [difficulty])

  if (!difficulty) {
    return (
      <DifficultySelect
        input={input}
        onChoose={(choice) => {
          sfx.select()
          setDifficulty(choice)
        }}
      />
    )
  }

  if (!board) {
    return (
      <div className="arcade-screen-center">
        <p>LOADING {difficulty.label} PUZZLE<span className="arcade-cursor" aria-hidden="true" /></p>
        <p className="arcade-dim">CONTACTING SUDOKU API</p>
      </div>
    )
  }

  return (
    <SudokuBoard
      input={input}
      difficulty={difficulty}
      puzzle={board.puzzle}
      source={board.source}
      onGameOver={onGameOver}
    />
  )
}

export default Sudoku
