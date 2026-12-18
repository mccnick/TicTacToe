import { useEffect, useRef, useState } from 'react'
import { sfx } from '../sound.js'

const SIZE = 4
const SWIPE_THRESHOLD = 28

function lineIndices(direction, line) {
  const positions = [0, 1, 2, 3]
  switch (direction) {
    case 'left':
      return positions.map((column) => line * SIZE + column)
    case 'right':
      return positions.map((column) => line * SIZE + (SIZE - 1 - column))
    case 'up':
      return positions.map((row) => row * SIZE + line)
    default:
      return positions.map((row) => (SIZE - 1 - row) * SIZE + line)
  }
}

function slideBoard(board, direction) {
  const next = Array(SIZE * SIZE).fill(0)
  const merged = new Set()
  let gained = 0
  let topMerge = 0

  for (let line = 0; line < SIZE; line += 1) {
    const indices = lineIndices(direction, line)
    const values = indices.map((index) => board[index]).filter(Boolean)
    let target = 0
    for (let position = 0; position < values.length; position += 1) {
      if (values[position] === values[position + 1]) {
        const value = values[position] * 2
        next[indices[target]] = value
        merged.add(indices[target])
        gained += value
        topMerge = Math.max(topMerge, value)
        position += 1
      } else {
        next[indices[target]] = values[position]
      }
      target += 1
    }
  }

  const moved = next.some((value, index) => value !== board[index])
  return { board: next, moved, gained, merged, topMerge }
}

function addRandomTile(board) {
  const empty = board.flatMap((value, index) => (value ? [] : [index]))
  if (!empty.length) return { board, spawned: null }
  const spawned = empty[Math.floor(Math.random() * empty.length)]
  const next = [...board]
  next[spawned] = Math.random() < 0.9 ? 2 : 4
  return { board: next, spawned }
}

function canMove(board) {
  return board.some((value, index) => {
    if (!value) return true
    const column = index % SIZE
    return (column < SIZE - 1 && board[index + 1] === value) ||
      (index + SIZE < board.length && board[index + SIZE] === value)
  })
}

function createInitialState() {
  const first = addRandomTile(Array(SIZE * SIZE).fill(0))
  const second = addRandomTile(first.board)
  return {
    board: second.board,
    score: 0,
    merged: new Set(),
    spawned: new Set([first.spawned, second.spawned]),
    won: false,
    over: false,
    turn: 0,
  }
}

function Game2048({ input, onGameOver }) {
  const [state, setState] = useState(createInitialState)
  const stateRef = useRef(state)
  const [banner, setBanner] = useState('')
  const boardRef = useRef(null)

  useEffect(() => {
    function move(direction) {
      const current = stateRef.current
      if (current.over) return
      const result = slideBoard(current.board, direction)
      if (!result.moved) return

      const withTile = addRandomTile(result.board)
      const reached2048 = !current.won && withTile.board.includes(2048)
      const next = {
        board: withTile.board,
        score: current.score + result.gained,
        merged: result.merged,
        spawned: new Set([withTile.spawned]),
        won: current.won || reached2048,
        over: !canMove(withTile.board),
        turn: current.turn + 1,
      }
      stateRef.current = next
      setState(next)

      if (reached2048) {
        sfx.milestone()
        setBanner('2048! KEEP GOING')
      } else if (result.topMerge) {
        sfx.merge(result.topMerge)
      } else {
        sfx.slide()
      }
    }

    const unsubscribe = input.subscribe((button) => {
      if (button === 'up' || button === 'down' || button === 'left' || button === 'right') {
        move(button)
      }
    })

    const boardElement = boardRef.current
    let start = null
    function onTouchStart(event) {
      const touch = event.touches[0]
      start = { x: touch.clientX, y: touch.clientY }
    }
    function onTouchMove(event) {
      if (start) event.preventDefault()
    }
    function onTouchEnd(event) {
      if (!start) return
      const touch = event.changedTouches[0]
      const dx = touch.clientX - start.x
      const dy = touch.clientY - start.y
      start = null
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_THRESHOLD) return
      if (Math.abs(dx) > Math.abs(dy)) {
        move(dx > 0 ? 'right' : 'left')
      } else {
        move(dy > 0 ? 'down' : 'up')
      }
    }
    boardElement.addEventListener('touchstart', onTouchStart, { passive: true })
    boardElement.addEventListener('touchmove', onTouchMove, { passive: false })
    boardElement.addEventListener('touchend', onTouchEnd)

    return () => {
      unsubscribe()
      boardElement.removeEventListener('touchstart', onTouchStart)
      boardElement.removeEventListener('touchmove', onTouchMove)
      boardElement.removeEventListener('touchend', onTouchEnd)
    }
  }, [input])

  useEffect(() => {
    if (!banner) return undefined
    const timeout = window.setTimeout(() => setBanner(''), 1800)
    return () => window.clearTimeout(timeout)
  }, [banner])

  useEffect(() => {
    if (!state.over) return undefined
    const timeout = window.setTimeout(() => onGameOver(state.score), 900)
    return () => window.clearTimeout(timeout)
  }, [state.over, state.score, onGameOver])

  const best = Math.max(...state.board)

  return (
    <div className="g2048">
      <div className="arcade-hud">
        <span>SCORE {String(state.score).padStart(6, '0')}</span>
        <span>TILE {best}</span>
      </div>
      <div ref={boardRef} className="g2048-board" aria-label="2048 board" role="grid">
        {state.board.map((value, index) => {
          const classes = ['g2048-cell']
          if (value) classes.push(`g2048-v${Math.min(value, 4096)}`)
          if (state.merged.has(index)) classes.push('is-merged')
          if (state.spawned.has(index)) classes.push('is-new')
          return (
            <div
              key={`${index}-${state.turn}`}
              className={classes.join(' ')}
              role="gridcell"
            >
              {value || ''}
            </div>
          )
        })}
      </div>
      <p className="arcade-hint">
        {state.over
          ? <span className="arcade-blink">NO MOVES LEFT</span>
          : banner || 'ARROWS / SWIPE TO MOVE · B MENU'}
      </p>
    </div>
  )
}

export default Game2048
