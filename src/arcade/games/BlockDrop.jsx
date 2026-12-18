import { useEffect, useRef } from 'react'
import { sfx } from '../sound.js'

const COLS = 10
const ROWS = 20
const CELL = 16
const BOARD_WIDTH = COLS * CELL
const SIDE_X = BOARD_WIDTH + 12
const WIDTH = BOARD_WIDTH + 86
const HEIGHT = ROWS * CELL
const GREEN = '#4dff7a'
const DIM = 'rgba(77, 255, 122, 0.18)'
const REPEAT_DELAY = 0.17
const REPEAT_RATE = 0.05
const SOFT_DROP_RATE = 0.04
const LOCK_DELAY = 0.5
const MAX_LOCK_RESETS = 15
const CLEAR_SECONDS = 0.22
const LINE_POINTS = [0, 100, 300, 500, 800]
const SWIPE_STEP = 22

const SHAPES = {
  I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
  O: [[1, 1], [1, 1]],
  T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
  S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
  Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
  J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
  L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
}

function rotateMatrix(matrix) {
  return matrix[0].map((_, column) => matrix.map((row) => row[column]).reverse())
}

function cellsOf(piece) {
  const cells = []
  piece.matrix.forEach((row, y) => row.forEach((filled, x) => {
    if (filled) cells.push([piece.x + x, piece.y + y])
  }))
  return cells
}

function fits(board, piece) {
  return cellsOf(piece).every(([x, y]) => x >= 0 && x < COLS && y < ROWS && (y < 0 || !board[y][x]))
}

function createBag() {
  const bag = Object.keys(SHAPES)
  for (let index = bag.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1))
    ;[bag[index], bag[swap]] = [bag[swap], bag[index]]
  }
  return bag
}

function spawnPiece(type) {
  const matrix = SHAPES[type]
  return { type, matrix, x: Math.floor((COLS - matrix[0].length) / 2), y: type === 'I' ? -1 : 0 }
}

function dropInterval(level) {
  return Math.max(0.05, 0.8 * 0.85 ** (level - 1))
}

function drawBlock(context, x, y, size = CELL) {
  context.fillStyle = GREEN
  context.fillRect(x + 1, y + 1, size - 2, size - 2)
  context.fillStyle = '#031007'
  context.fillRect(x + 4, y + 4, size - 8, size - 8)
}

function BlockDrop({ input, onGameOver }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas.getContext('2d')
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = WIDTH * pixelRatio
    canvas.height = HEIGHT * pixelRatio
    context.scale(pixelRatio, pixelRatio)

    const game = {
      board: Array.from({ length: ROWS }, () => Array(COLS).fill(0)),
      bag: createBag(),
      piece: null,
      next: null,
      score: 0,
      lines: 0,
      level: 1,
      gravityTimer: 0,
      lockTimer: 0,
      lockResets: 0,
      repeatDirection: 0,
      repeatTimer: 0,
      softDropTimer: 0,
      clearing: null,
      deadTimer: null,
    }
    let frame = 0
    let lastTime = performance.now()
    let finished = false

    function takeFromBag() {
      if (!game.bag.length) game.bag = createBag()
      return game.bag.pop()
    }

    function nextPiece() {
      game.piece = spawnPiece(game.next ?? takeFromBag())
      game.next = takeFromBag()
      game.gravityTimer = 0
      game.lockTimer = 0
      game.lockResets = 0
      if (!fits(game.board, game.piece)) {
        game.deadTimer = 1.2
        sfx.hit()
      }
    }

    function playing() {
      return game.piece && game.deadTimer === null && !game.clearing
    }

    function grounded() {
      return !fits(game.board, { ...game.piece, y: game.piece.y + 1 })
    }

    function resetLockIfGrounded() {
      if (grounded() && game.lockResets < MAX_LOCK_RESETS) {
        game.lockTimer = 0
        game.lockResets += 1
      }
    }

    function shift(direction) {
      if (!playing()) return false
      const moved = { ...game.piece, x: game.piece.x + direction }
      if (!fits(game.board, moved)) return false
      game.piece = moved
      resetLockIfGrounded()
      return true
    }

    function rotate() {
      if (!playing() || game.piece.type === 'O') return
      const matrix = rotateMatrix(game.piece.matrix)
      for (const kick of [0, -1, 1, -2, 2]) {
        const rotated = { ...game.piece, matrix, x: game.piece.x + kick }
        if (fits(game.board, rotated)) {
          game.piece = rotated
          resetLockIfGrounded()
          sfx.rotate()
          return
        }
      }
    }

    function softDrop() {
      if (!playing() || grounded()) return false
      game.piece = { ...game.piece, y: game.piece.y + 1 }
      game.gravityTimer = 0
      game.score += 1
      return true
    }

    function lockPiece() {
      let overflow = false
      for (const [x, y] of cellsOf(game.piece)) {
        if (y < 0) overflow = true
        else game.board[y][x] = 1
      }
      game.piece = null
      if (overflow) {
        game.deadTimer = 1.2
        sfx.hit()
        return
      }
      const fullRows = game.board.flatMap((row, y) => (row.every(Boolean) ? [y] : []))
      if (fullRows.length) {
        game.clearing = { rows: fullRows, timer: CLEAR_SECONDS }
        sfx.lineClear(fullRows.length)
      } else {
        sfx.lock()
        nextPiece()
      }
    }

    function hardDrop() {
      if (!playing()) return
      let distance = 0
      while (!grounded()) {
        game.piece = { ...game.piece, y: game.piece.y + 1 }
        distance += 1
      }
      game.score += distance * 2
      lockPiece()
    }

    function finishClear() {
      const { rows } = game.clearing
      game.board = game.board.filter((_, y) => !rows.includes(y))
      while (game.board.length < ROWS) game.board.unshift(Array(COLS).fill(0))
      game.score += LINE_POINTS[rows.length] * game.level
      game.lines += rows.length
      const level = Math.floor(game.lines / 10) + 1
      if (level > game.level) {
        game.level = level
        sfx.levelUp()
      }
      game.clearing = null
      nextPiece()
    }

    const unsubscribe = input.subscribe((button) => {
      if (button === 'left' || button === 'right') {
        const direction = button === 'left' ? -1 : 1
        if (shift(direction)) sfx.move()
        game.repeatDirection = direction
        game.repeatTimer = REPEAT_DELAY
      } else if (button === 'up') {
        rotate()
      } else if (button === 'down') {
        softDrop()
        game.softDropTimer = SOFT_DROP_RATE * 3
      } else if (button === 'a') {
        hardDrop()
      }
    })

    let touch = null
    function onPointerDown(event) {
      event.preventDefault()
      canvas.setPointerCapture?.(event.pointerId)
      touch = { x: event.clientX, y: event.clientY, startY: event.clientY, time: performance.now(), moved: false }
    }
    function onPointerMove(event) {
      if (!touch) return
      const dx = event.clientX - touch.x
      if (Math.abs(dx) >= SWIPE_STEP) {
        shift(Math.sign(dx))
        touch.x += Math.sign(dx) * SWIPE_STEP
        touch.moved = true
      }
      const dy = event.clientY - touch.y
      if (dy >= SWIPE_STEP) {
        softDrop()
        touch.y += SWIPE_STEP
        touch.moved = true
      }
    }
    function onPointerUp(event) {
      if (!touch) return
      const elapsed = performance.now() - touch.time
      const dy = event.clientY - touch.startY
      if (dy > 70 && elapsed < 250) hardDrop()
      else if (!touch.moved && elapsed < 300) rotate()
      touch = null
    }
    function onPointerCancel() {
      touch = null
    }
    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('pointercancel', onPointerCancel)

    function update(dt) {
      if (game.deadTimer !== null) {
        game.deadTimer -= dt
        if (game.deadTimer <= 0 && !finished) {
          finished = true
          onGameOver(game.score)
        }
        return
      }
      if (game.clearing) {
        game.clearing.timer -= dt
        if (game.clearing.timer <= 0) finishClear()
        return
      }
      if (!game.piece) return

      const held = input.isHeld('left') ? -1 : input.isHeld('right') ? 1 : 0
      if (held && held === game.repeatDirection) {
        game.repeatTimer -= dt
        while (game.repeatTimer <= 0) {
          shift(held)
          game.repeatTimer += REPEAT_RATE
        }
      } else {
        game.repeatDirection = 0
      }

      if (input.isHeld('down')) {
        game.softDropTimer -= dt
        while (game.softDropTimer <= 0) {
          softDrop()
          game.softDropTimer += SOFT_DROP_RATE
        }
      }

      if (grounded()) {
        game.lockTimer += dt
        if (game.lockTimer >= LOCK_DELAY) lockPiece()
      } else {
        game.gravityTimer += dt
        const interval = dropInterval(game.level)
        while (game.gravityTimer >= interval && !grounded()) {
          game.gravityTimer -= interval
          game.piece = { ...game.piece, y: game.piece.y + 1 }
        }
      }
    }

    function draw() {
      context.clearRect(0, 0, WIDTH, HEIGHT)
      context.shadowColor = GREEN
      context.shadowBlur = 4

      context.strokeStyle = DIM
      context.lineWidth = 1
      for (let x = 1; x < COLS; x += 1) {
        context.beginPath()
        context.moveTo(x * CELL + 0.5, 0)
        context.lineTo(x * CELL + 0.5, HEIGHT)
        context.stroke()
      }
      context.strokeStyle = GREEN
      context.strokeRect(0.5, 0.5, BOARD_WIDTH - 1, HEIGHT - 1)

      const flashing = game.clearing && Math.floor(game.clearing.timer * 20) % 2 === 0
      game.board.forEach((row, y) => row.forEach((filled, x) => {
        if (!filled) return
        if (game.clearing?.rows.includes(y)) {
          if (flashing) {
            context.fillStyle = GREEN
            context.fillRect(x * CELL, y * CELL, CELL, CELL)
          }
          return
        }
        drawBlock(context, x * CELL, y * CELL)
      }))

      if (game.piece && game.deadTimer === null) {
        let ghost = game.piece
        while (fits(game.board, { ...ghost, y: ghost.y + 1 })) ghost = { ...ghost, y: ghost.y + 1 }
        context.strokeStyle = 'rgba(77, 255, 122, 0.45)'
        for (const [x, y] of cellsOf(ghost)) {
          if (y >= 0) context.strokeRect(x * CELL + 2.5, y * CELL + 2.5, CELL - 5, CELL - 5)
        }
        for (const [x, y] of cellsOf(game.piece)) {
          if (y >= 0) drawBlock(context, x * CELL, y * CELL)
        }
      }

      context.fillStyle = GREEN
      context.font = '16px VT323, monospace'
      context.textBaseline = 'top'
      context.fillText('NEXT', SIDE_X, 4)
      if (game.next) {
        const matrix = SHAPES[game.next]
        const size = 12
        const offsetX = SIDE_X + (64 - matrix[0].length * size) / 2
        matrix.forEach((row, y) => row.forEach((filled, x) => {
          if (filled) drawBlock(context, offsetX + x * size, 26 + y * size, size)
        }))
      }
      const stats = [['SCORE', game.score], ['LINES', game.lines], ['LEVEL', game.level]]
      stats.forEach(([label, value], index) => {
        const y = 92 + index * 46
        context.fillStyle = GREEN
        context.globalAlpha = 0.6
        context.fillText(label, SIDE_X, y)
        context.globalAlpha = 1
        context.font = '20px VT323, monospace'
        context.fillText(String(value), SIDE_X, y + 15)
        context.font = '16px VT323, monospace'
      })

      if (game.deadTimer !== null) {
        context.fillStyle = 'rgba(2, 11, 4, 0.75)'
        context.fillRect(0, HEIGHT / 2 - 22, BOARD_WIDTH, 44)
        context.fillStyle = GREEN
        context.font = '26px VT323, monospace'
        context.textAlign = 'center'
        context.textBaseline = 'middle'
        context.fillText('TOPPED OUT', BOARD_WIDTH / 2, HEIGHT / 2)
        context.textAlign = 'left'
      }
    }

    function loop(time) {
      const dt = Math.min((time - lastTime) / 1000, 0.05)
      lastTime = time
      update(dt)
      draw()
      frame = window.requestAnimationFrame(loop)
    }
    nextPiece()
    frame = window.requestAnimationFrame(loop)

    return () => {
      window.cancelAnimationFrame(frame)
      unsubscribe()
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerCancel)
    }
  }, [input, onGameOver])

  return (
    <div className="arcade-canvas-game">
      <canvas
        ref={canvasRef}
        className="arcade-game-canvas blockdrop-canvas"
        aria-label="Block Drop. Left and right move, up rotates, down drops faster, A drops instantly."
      />
      <p className="arcade-hint">◀ ▶ MOVE · ▲ ROTATE · ▼ SOFT · A DROP</p>
    </div>
  )
}

export default BlockDrop
