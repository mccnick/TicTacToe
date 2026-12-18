import { useEffect, useRef } from 'react'
import { sfx } from '../sound.js'
import { GREEN, DIM_GREEN, GOLD, setupCanvas, toCanvasPoint, drawBanner, startLoop } from './canvasKit.js'

const WIDTH = 256
const HEIGHT = 320
const CELL = 16
const TOP = 16
const COLS = WIDTH / CELL
const ROWS = (HEIGHT - TOP) / CELL
const START_INTERVAL = 0.16
const MIN_INTERVAL = 0.065
const SPEED_STEP = 0.004
const GOLDEN_CHANCE = 0.2
const GOLDEN_SECONDS = 6
const GOLDEN_GROWTH = 3
const SWIPE_DISTANCE = 18
const DIRECTIONS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
}

function Snake({ input, onGameOver }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = setupCanvas(canvas, WIDTH, HEIGHT)
    const startX = Math.floor(COLS / 2)
    const startY = Math.floor(ROWS / 2)
    const game = {
      snake: [{ x: startX, y: startY }, { x: startX - 1, y: startY }, { x: startX - 2, y: startY }],
      direction: DIRECTIONS.right,
      queue: [],
      grow: 0,
      food: null,
      golden: null,
      eaten: 0,
      score: 0,
      stepTimer: 0,
      deadTimer: null,
      time: 0,
    }
    let finished = false

    function level() {
      return 1 + Math.floor(game.eaten / 5)
    }

    function occupied(x, y) {
      return game.snake.some((part) => part.x === x && part.y === y)
        || (game.food && game.food.x === x && game.food.y === y)
        || (game.golden && game.golden.x === x && game.golden.y === y)
    }

    function freeCell() {
      for (let attempt = 0; attempt < 500; attempt += 1) {
        const x = Math.floor(Math.random() * COLS)
        const y = Math.floor(Math.random() * ROWS)
        if (!occupied(x, y)) return { x, y }
      }
      return null
    }

    function turn(name) {
      const next = DIRECTIONS[name]
      const last = game.queue.at(-1) ?? game.direction
      if (!next || next === last || (next.x === -last.x && next.y === -last.y)) return
      if (game.queue.length < 2) game.queue.push(next)
    }

    function die() {
      game.deadTimer = 1.2
      sfx.hit()
    }

    function step() {
      if (game.queue.length) game.direction = game.queue.shift()
      const head = game.snake[0]
      const next = { x: head.x + game.direction.x, y: head.y + game.direction.y }
      const tailMoves = game.grow === 0
      const body = tailMoves ? game.snake.slice(0, -1) : game.snake
      if (next.x < 0 || next.x >= COLS || next.y < 0 || next.y >= ROWS
        || body.some((part) => part.x === next.x && part.y === next.y)) {
        die()
        return
      }
      game.snake.unshift(next)
      if (tailMoves) game.snake.pop()
      else game.grow -= 1

      if (game.food && next.x === game.food.x && next.y === game.food.y) {
        const previousLevel = level()
        game.eaten += 1
        game.score += 10 * previousLevel
        game.grow += 1
        game.food = null
        if (level() > previousLevel) sfx.levelUp()
        else sfx.eat()
        game.food = freeCell()
        if (!game.golden && Math.random() < GOLDEN_CHANCE) {
          const cell = freeCell()
          if (cell) {
            game.golden = { ...cell, timer: GOLDEN_SECONDS }
            sfx.goldenSpawn()
          }
        }
      } else if (game.golden && next.x === game.golden.x && next.y === game.golden.y) {
        game.score += 50 * level()
        game.grow += GOLDEN_GROWTH
        game.golden = null
        sfx.golden()
      }
    }

    const unsubscribe = input.subscribe((button) => {
      if (game.deadTimer === null) turn(button)
    })

    let swipe = null
    function onPointerDown(event) {
      event.preventDefault()
      canvas.setPointerCapture?.(event.pointerId)
      swipe = toCanvasPoint(canvas, event, WIDTH, HEIGHT)
    }
    function onPointerMove(event) {
      if (!swipe) return
      const point = toCanvasPoint(canvas, event, WIDTH, HEIGHT)
      const dx = point.x - swipe.x
      const dy = point.y - swipe.y
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_DISTANCE) return
      if (Math.abs(dx) > Math.abs(dy)) turn(dx > 0 ? 'right' : 'left')
      else turn(dy > 0 ? 'down' : 'up')
      swipe = point
    }
    function onPointerUp() {
      swipe = null
    }
    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('pointercancel', onPointerUp)

    function update(dt) {
      game.time += dt
      if (game.deadTimer !== null) {
        game.deadTimer -= dt
        if (game.deadTimer <= 0 && !finished) {
          finished = true
          onGameOver(game.score)
        }
        return
      }
      if (game.golden) {
        game.golden.timer -= dt
        if (game.golden.timer <= 0) {
          game.golden = null
          sfx.goldenGone()
        }
      }
      const interval = Math.max(MIN_INTERVAL, START_INTERVAL - game.eaten * SPEED_STEP)
      game.stepTimer += dt
      while (game.stepTimer >= interval && game.deadTimer === null) {
        game.stepTimer -= interval
        step()
      }
    }

    function draw() {
      context.clearRect(0, 0, WIDTH, HEIGHT)
      context.shadowColor = GREEN
      context.shadowBlur = 6
      context.fillStyle = GREEN
      context.font = '16px VT323, monospace'
      context.textBaseline = 'top'
      context.textAlign = 'left'
      context.fillText(`SCORE ${game.score}`, 4, 0)
      context.textAlign = 'right'
      context.fillText(`SPEED ${level()}`, WIDTH - 4, 0)
      context.textAlign = 'left'

      context.strokeStyle = DIM_GREEN
      context.strokeRect(0.5, TOP + 0.5, WIDTH - 1, HEIGHT - TOP - 1)

      if (game.food) {
        context.fillStyle = GREEN
        context.fillRect(game.food.x * CELL + 5, TOP + game.food.y * CELL + 5, CELL - 10, CELL - 10)
      }
      if (game.golden && (game.golden.timer > 2 || Math.floor(game.time * 8) % 2 === 0)) {
        context.save()
        context.fillStyle = GOLD
        context.shadowColor = GOLD
        context.shadowBlur = 10
        const cx = game.golden.x * CELL + CELL / 2
        const cy = TOP + game.golden.y * CELL + CELL / 2
        context.beginPath()
        context.moveTo(cx, cy - 6)
        context.lineTo(cx + 6, cy)
        context.lineTo(cx, cy + 6)
        context.lineTo(cx - 6, cy)
        context.closePath()
        context.fill()
        context.restore()
      }

      const dead = game.deadTimer !== null
      if (!dead || Math.floor(game.deadTimer * 10) % 2 === 0) {
        game.snake.forEach((part, index) => {
          const x = part.x * CELL
          const y = TOP + part.y * CELL
          context.fillStyle = GREEN
          context.globalAlpha = index === 0 ? 1 : Math.max(0.45, 1 - index * 0.02)
          context.fillRect(x + 1, y + 1, CELL - 2, CELL - 2)
          if (index > 0) {
            context.fillStyle = '#031007'
            context.fillRect(x + 5, y + 5, CELL - 10, CELL - 10)
          }
        })
        context.globalAlpha = 1
      }

      if (dead) drawBanner(context, WIDTH, HEIGHT, ['CRASHED'])
    }

    game.food = freeCell()
    const stopLoop = startLoop((dt) => {
      update(dt)
      draw()
    })

    return () => {
      stopLoop()
      unsubscribe()
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerUp)
    }
  }, [input, onGameOver])

  return (
    <div className="arcade-canvas-game">
      <canvas
        ref={canvasRef}
        className="arcade-game-canvas arcade-canvas-portrait"
        aria-label="Snake. Use the arrows, joystick, or swipe to steer. Golden food is worth bonus points."
      />
      <p className="arcade-hint">STEER · EAT · <span className="arcade-hint-gold">◆ GOLD = BONUS</span></p>
    </div>
  )
}

export default Snake
