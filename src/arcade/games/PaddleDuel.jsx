import { useEffect, useRef } from 'react'
import { sfx } from '../sound.js'
import { GREEN, DIM_GREEN, setupCanvas, toCanvasPoint, drawBanner, startLoop } from './canvasKit.js'

const WIDTH = 256
const HEIGHT = 320
const PADDLE_WIDTH = 44
const PADDLE_HEIGHT = 6
const PLAYER_Y = HEIGHT - 20
const CPU_Y = 14
const BALL_SIZE = 6
const PLAYER_SPEED = 240
const TOUCH_SPEED = 420
const CPU_BASE_SPEED = 120
const CPU_SPEED_PER_POINT = 8
const CPU_AIM_ERROR = 16
const BALL_START_SPEED = 170
const BALL_SPEEDUP = 12
const BALL_MAX_SPEED = 380
const MAX_BOUNCE_ANGLE = Math.PI / 3
const WIN_POINTS = 7
const SERVE_DELAY = 1
const SUBSTEP = 1 / 240

function PaddleDuel({ input, onGameOver }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = setupCanvas(canvas, WIDTH, HEIGHT)
    const game = {
      player: WIDTH / 2,
      cpu: WIDTH / 2,
      cpuError: 0,
      ball: { x: WIDTH / 2, y: HEIGHT / 2, vx: 0, vy: 0, speed: BALL_START_SPEED },
      serveTimer: SERVE_DELAY,
      serveToward: 1,
      playerPoints: 0,
      cpuPoints: 0,
      hits: 0,
      touchTarget: null,
      endTimer: null,
      winner: null,
    }
    let finished = false

    function score() {
      const winBonus = game.winner === 'player' ? 500 + (WIN_POINTS - game.cpuPoints) * 50 : 0
      return game.playerPoints * 100 + game.hits * 5 + winBonus
    }

    function serve() {
      const angle = (Math.random() - 0.5) * (Math.PI / 2.5)
      const ball = game.ball
      ball.x = WIDTH / 2
      ball.y = HEIGHT / 2
      ball.speed = BALL_START_SPEED
      ball.vx = Math.sin(angle) * ball.speed
      ball.vy = Math.cos(angle) * ball.speed * game.serveToward
      game.cpuError = (Math.random() * 2 - 1) * CPU_AIM_ERROR
    }

    function bounceOff(paddleX, direction) {
      const ball = game.ball
      const offset = Math.max(-1, Math.min(1, (ball.x - paddleX) / (PADDLE_WIDTH / 2)))
      const angle = offset * MAX_BOUNCE_ANGLE
      ball.speed = Math.min(BALL_MAX_SPEED, ball.speed + BALL_SPEEDUP)
      ball.vx = Math.sin(angle) * ball.speed
      ball.vy = Math.cos(angle) * ball.speed * direction
      sfx.paddle()
    }

    function pointTo(side) {
      if (side === 'player') game.playerPoints += 1
      else game.cpuPoints += 1
      sfx.point(side === 'player')
      game.ball.vx = 0
      game.ball.vy = 0
      game.serveToward = side === 'player' ? -1 : 1
      if (game.playerPoints >= WIN_POINTS || game.cpuPoints >= WIN_POINTS) {
        game.winner = side
        game.endTimer = 1.6
        if (side === 'player') sfx.milestone()
        else sfx.hit()
      } else {
        game.serveTimer = SERVE_DELAY
      }
    }

    function moveBall(dt) {
      const ball = game.ball
      const half = BALL_SIZE / 2
      const previousY = ball.y
      ball.x += ball.vx * dt
      ball.y += ball.vy * dt
      if (ball.x - half < 0 || ball.x + half > WIDTH) {
        ball.x = ball.x - half < 0 ? half : WIDTH - half
        ball.vx = -ball.vx
        sfx.wall()
      }
      const reach = PADDLE_WIDTH / 2 + half
      if (ball.vy > 0 && previousY + half <= PLAYER_Y && ball.y + half >= PLAYER_Y
        && Math.abs(ball.x - game.player) <= reach) {
        ball.y = PLAYER_Y - half
        game.hits += 1
        game.cpuError = (Math.random() * 2 - 1) * CPU_AIM_ERROR
        bounceOff(game.player, -1)
      } else if (ball.vy < 0 && previousY - half >= CPU_Y + PADDLE_HEIGHT && ball.y - half <= CPU_Y + PADDLE_HEIGHT
        && Math.abs(ball.x - game.cpu) <= reach) {
        ball.y = CPU_Y + PADDLE_HEIGHT + half
        bounceOff(game.cpu, 1)
      }
      if (ball.y > HEIGHT + BALL_SIZE) pointTo('cpu')
      else if (ball.y < -BALL_SIZE) pointTo('player')
    }

    function clampPaddle(x) {
      return Math.max(PADDLE_WIDTH / 2, Math.min(WIDTH - PADDLE_WIDTH / 2, x))
    }

    function update(dt) {
      if (game.endTimer !== null) {
        game.endTimer -= dt
        if (game.endTimer <= 0 && !finished) {
          finished = true
          onGameOver(score(), game.winner === 'player' ? 'YOU WIN' : '')
        }
        return
      }

      const steer = input.horizontal()
      if (steer) {
        game.touchTarget = null
        game.player += steer * PLAYER_SPEED * dt
      } else if (game.touchTarget !== null) {
        const delta = game.touchTarget - game.player
        game.player += Math.sign(delta) * Math.min(Math.abs(delta), TOUCH_SPEED * dt)
      }
      game.player = clampPaddle(game.player)

      const ball = game.ball
      const cpuTarget = ball.vy < 0 ? ball.x + game.cpuError : WIDTH / 2
      const cpuSpeed = CPU_BASE_SPEED + game.playerPoints * CPU_SPEED_PER_POINT
      const cpuDelta = cpuTarget - game.cpu
      game.cpu = clampPaddle(game.cpu + Math.sign(cpuDelta) * Math.min(Math.abs(cpuDelta), cpuSpeed * dt))

      if (game.serveTimer > 0) {
        game.serveTimer -= dt
        if (game.serveTimer <= 0) serve()
        return
      }
      let remaining = dt
      while (remaining > 0 && game.endTimer === null && game.serveTimer <= 0) {
        const slice = Math.min(SUBSTEP, remaining)
        moveBall(slice)
        remaining -= slice
      }
    }

    function draw() {
      context.clearRect(0, 0, WIDTH, HEIGHT)
      context.shadowColor = GREEN
      context.shadowBlur = 6

      context.strokeStyle = DIM_GREEN
      context.setLineDash([8, 8])
      context.beginPath()
      context.moveTo(0, HEIGHT / 2)
      context.lineTo(WIDTH, HEIGHT / 2)
      context.stroke()
      context.setLineDash([])

      context.fillStyle = GREEN
      context.globalAlpha = 0.55
      context.font = '40px VT323, monospace'
      context.textAlign = 'right'
      context.textBaseline = 'middle'
      context.fillText(String(game.cpuPoints), WIDTH - 12, HEIGHT / 2 - 28)
      context.fillText(String(game.playerPoints), WIDTH - 12, HEIGHT / 2 + 28)
      context.font = '14px VT323, monospace'
      context.textAlign = 'left'
      context.fillText('CPU', 8, HEIGHT / 2 - 14)
      context.fillText('YOU', 8, HEIGHT / 2 + 14)
      context.globalAlpha = 1

      context.fillRect(game.cpu - PADDLE_WIDTH / 2, CPU_Y, PADDLE_WIDTH, PADDLE_HEIGHT)
      context.fillRect(game.player - PADDLE_WIDTH / 2, PLAYER_Y, PADDLE_WIDTH, PADDLE_HEIGHT)
      if (game.endTimer === null && (game.serveTimer <= 0 || Math.floor(game.serveTimer * 6) % 2 === 0)) {
        context.fillRect(game.ball.x - BALL_SIZE / 2, game.ball.y - BALL_SIZE / 2, BALL_SIZE, BALL_SIZE)
      }

      if (game.endTimer !== null) {
        drawBanner(context, WIDTH, HEIGHT, [game.winner === 'player' ? 'YOU WIN!' : 'CPU WINS', `${game.playerPoints} - ${game.cpuPoints}`])
      }
    }

    function onPointer(event) {
      if (event.type === 'pointerdown') {
        event.preventDefault()
        canvas.setPointerCapture?.(event.pointerId)
      } else if (!event.buttons && event.pointerType === 'mouse') {
        return
      }
      game.touchTarget = toCanvasPoint(canvas, event, WIDTH, HEIGHT).x
    }
    canvas.addEventListener('pointerdown', onPointer)
    canvas.addEventListener('pointermove', onPointer)

    const stopLoop = startLoop((dt) => {
      update(dt)
      draw()
    })

    return () => {
      stopLoop()
      canvas.removeEventListener('pointerdown', onPointer)
      canvas.removeEventListener('pointermove', onPointer)
    }
  }, [input, onGameOver])

  return (
    <div className="arcade-canvas-game">
      <canvas
        ref={canvasRef}
        className="arcade-game-canvas arcade-canvas-portrait"
        aria-label={`Paddle Duel. Move left and right or drag to block the ball. First to ${WIN_POINTS} wins.`}
      />
      <p className="arcade-hint">◀ ▶ MOVE · FIRST TO {WIN_POINTS} WINS</p>
    </div>
  )
}

export default PaddleDuel
