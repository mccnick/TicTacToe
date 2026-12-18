export const GREEN = '#4dff7a'
export const DIM_GREEN = 'rgba(77, 255, 122, 0.25)'
export const BLUE = '#60cdff'
export const GOLD = '#ffd84d'
export const RED = '#ff5656'
export const SCREEN_BG = 'rgba(2, 11, 4, 0.78)'

export function setupCanvas(canvas, width, height) {
  const context = canvas.getContext('2d')
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = width * pixelRatio
  canvas.height = height * pixelRatio
  context.scale(pixelRatio, pixelRatio)
  return context
}

export function toCanvasPoint(canvas, event, width, height) {
  const rect = canvas.getBoundingClientRect()
  return {
    x: ((event.clientX - rect.left) / rect.width) * width,
    y: ((event.clientY - rect.top) / rect.height) * height,
  }
}

export function drawBanner(context, width, height, lines) {
  context.save()
  context.fillStyle = SCREEN_BG
  context.fillRect(0, height / 2 - 26, width, 52)
  context.fillStyle = GREEN
  context.shadowColor = GREEN
  context.shadowBlur = 6
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.font = '26px VT323, monospace'
  context.fillText(lines[0], width / 2, height / 2 - (lines[1] ? 8 : 0))
  if (lines[1]) {
    context.font = '16px VT323, monospace'
    context.fillText(lines[1], width / 2, height / 2 + 14)
  }
  context.restore()
}

// Drives a fixed requestAnimationFrame loop with a clamped delta in seconds.
export function startLoop(step) {
  let frame = 0
  let lastTime = performance.now()
  function loop(time) {
    const dt = Math.max(0, Math.min((time - lastTime) / 1000, 0.05))
    lastTime = time
    step(dt)
    frame = window.requestAnimationFrame(loop)
  }
  frame = window.requestAnimationFrame(loop)
  return () => window.cancelAnimationFrame(frame)
}
