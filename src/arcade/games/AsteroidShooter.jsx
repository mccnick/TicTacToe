import { useEffect, useRef } from 'react'
import { sfx } from '../sound.js'

const WIDTH = 320
const HEIGHT = 420
const SHIP_Y = HEIGHT - 34
const SHIP_RADIUS = 10
const SHIP_SPEED = 230
const BULLET_SPEED = 440
const SHOT_INTERVAL = 0.2
const OVERHEAT_SHOTS = 6
const OVERHEAT_WINDOW = 2
const OVERHEAT_DURATION = 1.5
const START_LIVES = 3
const INVULNERABLE_SECONDS = 2
const LEVEL_DURATION = 20
const LEVEL_LINE_SPEED = 55
const LEVEL_BONUS = 250
const LEVEL_BANNER_SECONDS = 1.8
const GREEN = '#4dff7a'
const RED = '#ff5656'
const ROCK_TYPES = {
  large: { radius: 26, points: 20, splitInto: 'medium' },
  medium: { radius: 16, points: 50, splitInto: 'small' },
  small: { radius: 9, points: 100, splitInto: null },
}

function random(min, max) {
  return min + Math.random() * (max - min)
}

function createRock(size, x, y, difficulty, drift = random(-25, 25)) {
  const { radius } = ROCK_TYPES[size]
  const vertexCount = Math.floor(random(8, 12))
  return {
    size,
    radius,
    x,
    y,
    vx: drift,
    vy: random(45, 85) + difficulty * 18 + (size === 'small' ? 20 : 0),
    angle: random(0, Math.PI * 2),
    spin: random(-1.6, 1.6),
    shape: Array.from({ length: vertexCount }, () => random(0.72, 1.1)),
  }
}

function createGame() {
  return {
    shipX: WIDTH / 2,
    bullets: [],
    rocks: [],
    particles: [],
    stars: Array.from({ length: 50 }, () => ({
      x: random(0, WIDTH),
      y: random(0, HEIGHT),
      speed: random(12, 60),
    })),
    score: 0,
    lives: START_LIVES,
    elapsed: 0,
    spawnTimer: 0.6,
    nextShotAt: 0,
    recentShots: [],
    invulnerable: 1,
    level: 1,
    levelTimer: LEVEL_DURATION,
    levelLine: null,
    levelBanner: LEVEL_BANNER_SECONDS,
    levelBonus: 0,
    deadTimer: null,
    pointer: null,
  }
}

function burst(game, x, y, count, speed) {
  for (let index = 0; index < count; index += 1) {
    const angle = random(0, Math.PI * 2)
    const velocity = random(speed * 0.3, speed)
    game.particles.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity,
      life: random(0.3, 0.8),
    })
  }
}

function drawShip(context, x, y, scale = 1, overheated = false) {
  context.beginPath()
  context.moveTo(x, y - 12 * scale)
  context.lineTo(x + 10 * scale, y + 9 * scale)
  context.lineTo(x + 4 * scale, y + 5 * scale)
  context.lineTo(x - 4 * scale, y + 5 * scale)
  context.lineTo(x - 10 * scale, y + 9 * scale)
  context.closePath()
  context.stroke()

  if (overheated) {
    context.save()
    context.strokeStyle = RED
    context.shadowColor = RED
    context.beginPath()
    context.moveTo(x - 4 * scale, y - 3.6 * scale)
    context.lineTo(x, y - 12 * scale)
    context.lineTo(x + 4 * scale, y - 3.6 * scale)
    context.stroke()
    context.restore()
  }
}

function AsteroidShooter({ input, onGameOver }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas.getContext('2d')
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = WIDTH * pixelRatio
    canvas.height = HEIGHT * pixelRatio
    context.scale(pixelRatio, pixelRatio)

    const game = createGame()
    let frame = 0
    let lastTime = performance.now()
    let finished = false
    let overheatedUntil = 0

    function fire() {
      const { elapsed } = game
      if (game.deadTimer !== null || elapsed < game.nextShotAt || elapsed < overheatedUntil) return
      game.nextShotAt = elapsed + SHOT_INTERVAL
      game.bullets.push({ x: game.shipX, y: SHIP_Y - 12 })
      sfx.shoot()

      game.recentShots = game.recentShots.filter((shotAt) => elapsed - shotAt <= OVERHEAT_WINDOW)
      game.recentShots.push(elapsed)
      if (game.recentShots.length === OVERHEAT_SHOTS) {
        overheatedUntil = elapsed + OVERHEAT_DURATION
        game.recentShots.length = 0
      }
    }

    const unsubscribe = input.subscribe((button) => {
      if (button === 'a') fire()
    })

    function pointerToGameX(event) {
      const rect = canvas.getBoundingClientRect()
      return ((event.clientX - rect.left) / rect.width) * WIDTH
    }
    function onPointerDown(event) {
      event.preventDefault()
      canvas.setPointerCapture?.(event.pointerId)
      game.pointer = pointerToGameX(event)
    }
    function onPointerMove(event) {
      if (game.pointer !== null) game.pointer = pointerToGameX(event)
    }
    function onPointerUp() {
      game.pointer = null
    }
    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('pointercancel', onPointerUp)

    function update(dt) {
      game.elapsed += dt
      const difficulty = Math.min((game.level - 1) * 0.6, 5)

      for (const star of game.stars) {
        star.y += star.speed * dt
        if (star.y > HEIGHT) {
          star.y = 0
          star.x = random(0, WIDTH)
        }
      }

      if (game.deadTimer === null) {
        if (game.pointer !== null) {
          const delta = game.pointer - game.shipX
          game.shipX += Math.sign(delta) * Math.min(Math.abs(delta), SHIP_SPEED * 1.4 * dt)
        } else {
          game.shipX += input.horizontal() * SHIP_SPEED * dt
        }
        game.shipX = Math.max(14, Math.min(WIDTH - 14, game.shipX))

        if (input.isHeld('a') || game.pointer !== null) fire()
        game.invulnerable = Math.max(0, game.invulnerable - dt)

        game.levelBanner = Math.max(0, game.levelBanner - dt)
        if (game.levelLine) {
          game.levelLine.y += LEVEL_LINE_SPEED * dt
          if (game.levelLine.y >= SHIP_Y) {
            game.level = game.levelLine.level
            game.levelBonus = LEVEL_BONUS * (game.level - 1)
            game.score += game.levelBonus
            game.levelLine = null
            game.levelTimer = LEVEL_DURATION
            game.levelBanner = LEVEL_BANNER_SECONDS
            sfx.levelUp()
          }
        } else {
          game.levelTimer -= dt
          if (game.levelTimer <= 0) game.levelLine = { y: 0, level: game.level + 1 }
        }
      } else {
        game.deadTimer -= dt
      }

      game.spawnTimer -= dt
      if (game.spawnTimer <= 0) {
        const size = Math.random() < 0.45 ? 'large' : Math.random() < 0.6 ? 'medium' : 'small'
        const radius = ROCK_TYPES[size].radius
        game.rocks.push(createRock(size, random(radius, WIDTH - radius), -radius, difficulty))
        game.spawnTimer = Math.max(0.32, 1.15 - difficulty * 0.2) * random(0.7, 1.3)
      }

      for (const bullet of game.bullets) bullet.y -= BULLET_SPEED * dt
      game.bullets = game.bullets.filter((bullet) => bullet.y > -10)

      for (const rock of game.rocks) {
        rock.x += rock.vx * dt
        rock.y += rock.vy * dt
        rock.angle += rock.spin * dt
        if (rock.x < rock.radius || rock.x > WIDTH - rock.radius) {
          rock.vx *= -1
          rock.x = Math.max(rock.radius, Math.min(WIDTH - rock.radius, rock.x))
        }
      }

      const spawnedRocks = []
      for (const rock of game.rocks) {
        for (const bullet of game.bullets) {
          if (bullet.hit || rock.destroyed) continue
          if (Math.hypot(bullet.x - rock.x, bullet.y - rock.y) < rock.radius) {
            bullet.hit = true
            rock.destroyed = true
            const type = ROCK_TYPES[rock.size]
            game.score += type.points
            burst(game, rock.x, rock.y, 10, 120)
            sfx.explode()
            if (type.splitInto) {
              spawnedRocks.push(
                createRock(type.splitInto, rock.x, rock.y, difficulty, rock.vx - 45),
                createRock(type.splitInto, rock.x, rock.y, difficulty, rock.vx + 45),
              )
            }
          }
        }

        if (
          !rock.destroyed &&
          game.deadTimer === null &&
          game.invulnerable === 0 &&
          Math.hypot(rock.x - game.shipX, rock.y - SHIP_Y) < rock.radius + SHIP_RADIUS
        ) {
          rock.destroyed = true
          game.lives -= 1
          burst(game, game.shipX, SHIP_Y, 28, 180)
          sfx.hit()
          if (game.lives <= 0) {
            game.deadTimer = 1.4
          } else {
            game.invulnerable = INVULNERABLE_SECONDS
          }
        }
      }
      game.rocks = game.rocks
        .filter((rock) => !rock.destroyed && rock.y - rock.radius < HEIGHT)
        .concat(spawnedRocks)
      game.bullets = game.bullets.filter((bullet) => !bullet.hit)

      for (const particle of game.particles) {
        particle.x += particle.vx * dt
        particle.y += particle.vy * dt
        particle.life -= dt
      }
      game.particles = game.particles.filter((particle) => particle.life > 0)

      if (game.deadTimer !== null && game.deadTimer <= 0 && !finished) {
        finished = true
        onGameOver(game.score)
      }
    }

    function draw() {
      context.clearRect(0, 0, WIDTH, HEIGHT)
      context.lineWidth = 1.5
      context.strokeStyle = GREEN
      context.fillStyle = GREEN
      context.shadowColor = GREEN
      context.shadowBlur = 6

      context.globalAlpha = 0.35
      for (const star of game.stars) context.fillRect(star.x, star.y, 1.2, 1.2)
      context.globalAlpha = 1

      for (const rock of game.rocks) {
        context.beginPath()
        rock.shape.forEach((scale, index) => {
          const angle = rock.angle + (index / rock.shape.length) * Math.PI * 2
          const x = rock.x + Math.cos(angle) * rock.radius * scale
          const y = rock.y + Math.sin(angle) * rock.radius * scale
          if (index === 0) context.moveTo(x, y)
          else context.lineTo(x, y)
        })
        context.closePath()
        context.stroke()
      }

      for (const bullet of game.bullets) context.fillRect(bullet.x - 1, bullet.y - 5, 2, 8)

      if (game.levelLine) {
        const { y, level } = game.levelLine
        context.save()
        context.setLineDash([6, 5])
        context.beginPath()
        context.moveTo(0, y)
        context.lineTo(WIDTH, y)
        context.stroke()
        context.restore()
        context.save()
        context.shadowBlur = 0
        context.font = '14px VT323, monospace'
        context.textAlign = 'center'
        context.textBaseline = 'bottom'
        context.fillText(`LEVEL ${level}`, WIDTH / 2, y - 3)
        context.restore()
      }

      for (const particle of game.particles) {
        context.globalAlpha = Math.max(particle.life, 0)
        context.fillRect(particle.x, particle.y, 2, 2)
      }
      context.globalAlpha = 1

      const blinking = game.invulnerable > 0 && Math.floor(game.invulnerable * 10) % 2 === 0
      const overheated = game.deadTimer === null && game.elapsed < overheatedUntil
      if (game.deadTimer === null && !blinking) drawShip(context, game.shipX, SHIP_Y, 1, overheated)

      context.shadowBlur = 0
      context.font = '18px VT323, monospace'
      context.textBaseline = 'top'
      context.fillText(`SCORE ${String(game.score).padStart(6, '0')}`, 8, 6)
      context.fillText(`LEVEL ${game.level}`, 8, 24)
      if (game.levelBanner > 0 && game.deadTimer === null && Math.floor(game.levelBanner * 6) % 2 === 0) {
        context.save()
        context.textAlign = 'center'
        context.font = '32px VT323, monospace'
        context.fillText(`LEVEL ${game.level}`, WIDTH / 2, HEIGHT / 2 - 28)
        if (game.levelBonus) {
          context.font = '18px VT323, monospace'
          context.fillText(`BONUS +${game.levelBonus}`, WIDTH / 2, HEIGHT / 2 + 8)
        }
        context.restore()
      }
      for (let life = 0; life < game.lives; life += 1) {
        drawShip(context, WIDTH - 14 - life * 18, 16, 0.6)
      }
      if (overheated) {
        context.save()
        context.fillStyle = RED
        context.textAlign = 'center'
        context.fillText('COOLDOWN', WIDTH / 2, HEIGHT - 21)
        context.restore()
      }
    }

    function loop(time) {
      const dt = Math.min((time - lastTime) / 1000, 0.05)
      lastTime = time
      update(dt)
      draw()
      frame = window.requestAnimationFrame(loop)
    }
    frame = window.requestAnimationFrame(loop)

    return () => {
      window.cancelAnimationFrame(frame)
      unsubscribe()
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerUp)
    }
  }, [input, onGameOver])

  return (
    <div className="asteroids">
      <canvas
        ref={canvasRef}
        className="asteroids-canvas"
        aria-label="Asteroid shooter. Move with left and right, fire with A or space."
      />
      <p className="arcade-hint">◀ ▶ MOVE · A / SPACE FIRE · TOUCH TO STEER</p>
    </div>
  )
}

export default AsteroidShooter
