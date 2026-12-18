import { useEffect, useRef } from 'react'
import { sfx } from '../sound.js'
import { GREEN, DIM_GREEN, BLUE, GOLD, RED, setupCanvas, toCanvasPoint, drawBanner, startLoop } from './canvasKit.js'

const WIDTH = 256
const HEIGHT = 320
const ROAD_LEFT = 24
const ROAD_RIGHT = WIDTH - 24
const LANES = 4
const LANE_WIDTH = (ROAD_RIGHT - ROAD_LEFT) / LANES
const CAR_WIDTH = 30
const CAR_HEIGHT = 36
const PLAYER_Y = HEIGHT - 64
const STEER_SPEED = 210
const TOUCH_SPEED = 360
const START_SPEED = 180
const SPEED_GAIN = 4
const MAX_SPEED = 420
const BOOST_MULTIPLIER = 1.6
const FUEL_DRAIN = 3.5
const BOOST_FUEL_DRAIN = 6
const FUEL_CAN = 30
const SHIELD_SECONDS = 10
const DOUBLE_SECONDS = 8
const NEAR_MISS_GAP = 12
const NEAR_MISS_POINTS = 50
const DASH = 20

function laneCenter(lane) {
  return ROAD_LEFT + LANE_WIDTH * (lane + 0.5)
}

function overlaps(a, b, inset = 2) {
  return Math.abs(a.x - b.x) < (a.width + b.width) / 2 - inset
    && Math.abs(a.y + a.height / 2 - (b.y + b.height / 2)) < (a.height + b.height) / 2 - inset
}

function drawCar(context, x, y, color) {
  const left = x - CAR_WIDTH / 2
  context.strokeStyle = color
  context.fillStyle = color
  context.shadowColor = color
  context.lineWidth = 2
  context.strokeRect(left + 3, y + 1, CAR_WIDTH - 6, CAR_HEIGHT - 2)
  context.fillRect(left + 6, y + 8, CAR_WIDTH - 12, 5)
  context.fillRect(left + 6, y + CAR_HEIGHT - 11, CAR_WIDTH - 12, 4)
  for (const wheelY of [y + 5, y + CAR_HEIGHT - 13]) {
    context.fillRect(left, wheelY, 3, 8)
    context.fillRect(left + CAR_WIDTH - 3, wheelY, 3, 8)
  }
  context.lineWidth = 1
}

function NeonRacer({ input, onGameOver }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = setupCanvas(canvas, WIDTH, HEIGHT)
    const game = {
      x: laneCenter(1),
      touchTarget: null,
      speed: START_SPEED,
      boosting: false,
      fuel: 100,
      score: 0,
      distance: 0,
      roadOffset: 0,
      traffic: [],
      pickups: [],
      trafficTimer: 1,
      pickupTimer: 3,
      shield: 0,
      double: 0,
      popups: [],
      endTimer: null,
      endReason: '',
      time: 0,
    }
    let finished = false

    function player() {
      return { x: game.x, y: PLAYER_Y, width: CAR_WIDTH, height: CAR_HEIGHT }
    }

    function popup(text, color = GREEN) {
      game.popups.push({ text, color, x: game.x, y: PLAYER_Y - 10, timer: 0.9 })
    }

    function spawnTraffic() {
      const blocked = new Set(game.traffic.filter((car) => car.y < 90).map((car) => car.lane))
      const open = [...Array(LANES).keys()].filter((lane) => !blocked.has(lane))
      if (open.length <= 1 || blocked.size >= LANES - 1) return
      const lane = open[Math.floor(Math.random() * open.length)]
      game.traffic.push({
        lane,
        x: laneCenter(lane),
        y: -CAR_HEIGHT - 4,
        width: CAR_WIDTH,
        height: CAR_HEIGHT,
        cruise: 50 + Math.random() * 70,
        passed: false,
      })
    }

    function spawnPickup() {
      const roll = Math.random()
      const kind = roll < 0.65 ? 'fuel' : roll < 0.85 ? 'shield' : 'double'
      const lane = Math.floor(Math.random() * LANES)
      const pickup = { kind, x: laneCenter(lane), y: -20, width: 16, height: 16 }
      if (game.traffic.some((car) => overlaps(car, { ...pickup, y: pickup.y - 30, height: 70 }, 0))) return
      game.pickups.push(pickup)
    }

    function end(reason) {
      game.endTimer = 1.5
      game.endReason = reason
      sfx.hit()
    }

    function update(dt) {
      game.time += dt
      game.popups.forEach((item) => {
        item.timer -= dt
        item.y -= 30 * dt
      })
      game.popups = game.popups.filter((item) => item.timer > 0)
      if (game.endTimer !== null) {
        game.endTimer -= dt
        if (game.endTimer <= 0 && !finished) {
          finished = true
          onGameOver(Math.floor(game.score))
        }
        return
      }

      const steer = input.horizontal()
      if (steer) {
        game.touchTarget = null
        game.x += steer * STEER_SPEED * dt
      } else if (game.touchTarget !== null) {
        const delta = game.touchTarget - game.x
        game.x += Math.sign(delta) * Math.min(Math.abs(delta), TOUCH_SPEED * dt)
      }
      game.x = Math.max(ROAD_LEFT + CAR_WIDTH / 2, Math.min(ROAD_RIGHT - CAR_WIDTH / 2, game.x))

      game.speed = Math.min(MAX_SPEED, game.speed + SPEED_GAIN * dt)
      game.boosting = input.isHeld('a') && game.fuel > 0
      const roadSpeed = game.speed * (game.boosting ? BOOST_MULTIPLIER : 1)
      const multiplier = game.double > 0 ? 2 : 1
      game.fuel = Math.max(0, game.fuel - (FUEL_DRAIN + (game.boosting ? BOOST_FUEL_DRAIN : 0)) * dt)
      game.distance += roadSpeed * dt
      game.score += (roadSpeed * dt / 10) * multiplier
      game.roadOffset = (game.roadOffset + roadSpeed * dt) % (DASH * 2)
      game.shield = Math.max(0, game.shield - dt)
      game.double = Math.max(0, game.double - dt)

      game.trafficTimer -= dt
      if (game.trafficTimer <= 0) {
        spawnTraffic()
        game.trafficTimer = Math.max(0.42, 1.1 - game.distance / 30000) * (0.7 + Math.random() * 0.6)
      }
      game.pickupTimer -= dt
      if (game.pickupTimer <= 0) {
        spawnPickup()
        game.pickupTimer = 3 + Math.random() * 2
      }

      const me = player()
      for (const car of game.traffic) {
        car.y += (roadSpeed - car.cruise) * dt
        if (car.wrecked) continue
        if (overlaps(me, car)) {
          if (game.shield > 0) {
            game.shield = 0
            car.wrecked = true
            sfx.shield()
            popup('SHIELD!', BLUE)
            continue
          }
          end('WRECKED')
          return
        }
        if (!car.passed && car.y > PLAYER_Y + CAR_HEIGHT) {
          car.passed = true
          const gap = Math.abs(car.x - game.x) - CAR_WIDTH
          if (gap < NEAR_MISS_GAP) {
            const points = NEAR_MISS_POINTS * multiplier
            game.score += points
            sfx.nearMiss()
            popup(`NEAR MISS +${points}`)
          }
        }
      }
      game.traffic = game.traffic.filter((car) => car.y < HEIGHT + 10)

      for (const pickup of game.pickups) {
        pickup.y += roadSpeed * dt
        if (!pickup.taken && overlaps(me, pickup, 0)) {
          pickup.taken = true
          sfx.pickup()
          if (pickup.kind === 'fuel') {
            game.fuel = Math.min(100, game.fuel + FUEL_CAN)
            popup('+FUEL', GOLD)
          } else if (pickup.kind === 'shield') {
            game.shield = SHIELD_SECONDS
            popup('SHIELD', BLUE)
          } else {
            game.double = DOUBLE_SECONDS
            popup('x2 SCORE', BLUE)
          }
        }
      }
      game.pickups = game.pickups.filter((pickup) => !pickup.taken && pickup.y < HEIGHT + 10)

      if (game.fuel <= 0) end('OUT OF FUEL')
    }

    function draw() {
      context.clearRect(0, 0, WIDTH, HEIGHT)
      context.shadowBlur = 6
      context.shadowColor = GREEN

      context.fillStyle = 'rgba(77, 255, 122, 0.04)'
      context.fillRect(ROAD_LEFT, 0, ROAD_RIGHT - ROAD_LEFT, HEIGHT)
      context.fillStyle = GREEN
      context.fillRect(ROAD_LEFT - 2, 0, 2, HEIGHT)
      context.fillRect(ROAD_RIGHT, 0, 2, HEIGHT)
      for (let y = -DASH * 2 + game.roadOffset; y < HEIGHT; y += DASH * 2) {
        context.globalAlpha = 0.5
        context.fillRect(4, y, 10, DASH)
        context.fillRect(WIDTH - 14, y + DASH, 10, DASH)
        context.globalAlpha = 1
        for (let lane = 1; lane < LANES; lane += 1) {
          context.fillStyle = DIM_GREEN
          context.fillRect(ROAD_LEFT + lane * LANE_WIDTH - 1, y, 2, DASH)
          context.fillStyle = GREEN
        }
      }

      context.font = '14px VT323, monospace'
      context.textAlign = 'center'
      context.textBaseline = 'middle'
      for (const pickup of game.pickups) {
        const color = pickup.kind === 'fuel' ? GOLD : BLUE
        context.strokeStyle = color
        context.fillStyle = color
        context.shadowColor = color
        context.strokeRect(pickup.x - 8, pickup.y, 16, 16)
        context.fillText(pickup.kind === 'fuel' ? 'F' : pickup.kind === 'shield' ? 'S' : 'x2', pickup.x, pickup.y + 9)
      }

      for (const car of game.traffic) {
        drawCar(context, car.x, car.y, car.wrecked ? DIM_GREEN : RED)
      }

      const crashed = game.endTimer !== null && game.endReason === 'WRECKED'
      if (!crashed || Math.floor(game.endTimer * 10) % 2 === 0) {
        if (game.boosting && game.endTimer === null) {
          const flame = 8 + Math.random() * 8
          context.fillStyle = BLUE
          context.shadowColor = BLUE
          context.fillRect(game.x - 7, PLAYER_Y + CAR_HEIGHT, 4, flame)
          context.fillRect(game.x + 3, PLAYER_Y + CAR_HEIGHT, 4, flame)
        }
        drawCar(context, game.x, PLAYER_Y, GREEN)
        if (game.shield > 0 && (game.shield > 2 || Math.floor(game.time * 8) % 2 === 0)) {
          context.strokeStyle = BLUE
          context.shadowColor = BLUE
          context.beginPath()
          context.ellipse(game.x, PLAYER_Y + CAR_HEIGHT / 2, 18, 26, 0, 0, Math.PI * 2)
          context.stroke()
        }
      }

      for (const item of game.popups) {
        context.globalAlpha = Math.min(1, item.timer * 2)
        context.fillStyle = item.color
        context.shadowColor = item.color
        context.fillText(item.text, Math.max(40, Math.min(WIDTH - 40, item.x)), item.y)
      }
      context.globalAlpha = 1

      context.fillStyle = 'rgba(2, 11, 4, 0.7)'
      context.fillRect(0, 0, WIDTH, 20)
      context.fillStyle = GREEN
      context.shadowColor = GREEN
      context.font = '16px VT323, monospace'
      context.textBaseline = 'top'
      context.textAlign = 'left'
      context.fillText(`${Math.floor(game.score)}`, 4, 2)
      context.textAlign = 'center'
      const kph = Math.round(game.speed * (game.boosting ? BOOST_MULTIPLIER : 1) / 2)
      context.fillText(`${kph} KPH${game.double > 0 ? ' x2' : ''}`, WIDTH / 2, 2)
      const lowFuel = game.fuel < 25
      context.fillStyle = lowFuel && Math.floor(game.time * 4) % 2 === 0 ? RED : GOLD
      context.shadowColor = context.fillStyle
      context.textAlign = 'right'
      context.fillText('FUEL', WIDTH - 48, 2)
      context.strokeStyle = context.fillStyle
      context.strokeRect(WIDTH - 45.5, 5.5, 41, 9)
      context.fillRect(WIDTH - 44, 7, 38 * (game.fuel / 100), 6)

      if (game.endTimer !== null) {
        drawBanner(context, WIDTH, HEIGHT, [game.endReason, `${Math.floor(game.distance / 100)} M`])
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
        aria-label="Neon Racer. Steer left and right to dodge traffic, collect fuel and power-ups, and hold A to boost."
      />
      <p className="arcade-hint">◀ ▶ STEER · HOLD A BOOST · GRAB FUEL</p>
    </div>
  )
}

export default NeonRacer
